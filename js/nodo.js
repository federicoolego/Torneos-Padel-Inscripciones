/**
 * Vista NODO — visor público de parejas inscriptas de un torneo de NODO.
 *
 * Llama al RPC público de Supabase `torneos_nodo_publico` con la apikey
 * "publishable" embebida en el bundle de nodotorneos.vercel.app: es la misma
 * llamada que hace el navegador de cualquier visitante al abrir la página
 * pública de un torneo, no requiere ni otorga acceso de admin.
 *
 * El RPC no trae un flag de conflicto de horario calculado en el server (a
 * diferencia de Circuito PM, que sí lo expone vía `schedule_problems`). Acá
 * se calcula un heurístico del lado del cliente: parejas de la misma zona
 * que declararon el mismo horario quedan marcadas como "posible choque"
 * para que se revisen a mano — no reemplaza el armado real de partidos.
 */

const NODO_ESTADO_LABELS = {
  pendiente: 'Pendiente',
  en_curso: 'En curso',
  finalizado: 'Finalizado',
  cancelado: 'Cancelado',
};

const NODO_ESTADO_PILL_CLASS = {
  pendiente: 'pendiente',
  en_curso: 'nodo-en-curso',
  finalizado: 'nodo-finalizado',
  cancelado: 'closed',
};

function nodoExtractId(rawInput) {
  if (!rawInput) return '';
  const trimmed = rawInput.trim();
  const m = trimmed.match(/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/);
  return m ? m[0] : trimmed;
}

function nodoFmtFecha(f) {
  if (!f) return '-';
  const [y, m, d] = f.split('-');
  if (!y || !m || !d) return f;
  return `${d}/${m}/${y}`;
}

function nodoEscapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function nodoStatusEl() { return document.getElementById('nodoStatus'); }

function nodoRenderLoading() {
  nodoStatusEl().innerHTML = `
    <div class="ranking-empty">
      <div class="icon"><span class="spinner"></span></div>
      <strong>Buscando torneo...</strong>
    </div>`;
}

function nodoRenderError(msg) {
  nodoStatusEl().innerHTML = `
    <div class="error-box">
      <h3>⚠ Error</h3>
      <p>${nodoEscapeHtml(msg)}</p>
    </div>`;
}

/**
 * Agrupa parejas por zona + horario declarado (normalizado). Si 2+ parejas
 * de la misma zona declararon exactamente el mismo horario, se marcan todas
 * como posible choque.
 */
function nodoDetectarConflictos(parejas) {
  const grupos = new Map();
  parejas.forEach((p, idx) => {
    const horario = (p.horario || '').trim();
    if (!horario) return;
    const zona = (p.zona ?? null) !== null ? p.zona : 'sz';
    const key = `${zona}::${horario.toLowerCase()}`;
    if (!grupos.has(key)) grupos.set(key, []);
    grupos.get(key).push(idx);
  });
  const conflictivos = new Set();
  grupos.forEach((idxs) => { if (idxs.length > 1) idxs.forEach((i) => conflictivos.add(i)); });
  return conflictivos;
}

function nodoRenderDisponibilidad(d) {
  if (d === null || d === undefined || d === '') return '<span class="empty-cell">—</span>';
  if (typeof d === 'string') return nodoEscapeHtml(d);
  try {
    const entries = Object.entries(d).filter(([, v]) => v !== null && v !== '' && v !== undefined);
    if (!entries.length) return '<span class="empty-cell">—</span>';
    return entries.map(([k, v]) => `<div><span class="mono">${nodoEscapeHtml(k)}:</span> ${nodoEscapeHtml(v)}</div>`).join('');
  } catch (e) {
    return nodoEscapeHtml(JSON.stringify(d));
  }
}

function nodoRenderTorneo(data) {
  const torneo = data.torneo || {};
  const parejas = Array.isArray(data.parejas) ? data.parejas : [];
  const estadoKey = (torneo.estado || 'pendiente').trim();
  const estadoLbl = NODO_ESTADO_LABELS[estadoKey] || estadoKey;
  const estadoPillClass = NODO_ESTADO_PILL_CLASS[estadoKey] || '';
  const statusEl = nodoStatusEl();

  const headerHtml = `
    <div class="header">
      <h1>🏆 ${nodoEscapeHtml(torneo.nombre || 'Torneo')}</h1>
      <div class="meta">
        ${torneo.categoria ? `<span class="badge">${nodoEscapeHtml(torneo.categoria)}</span>` : ''}
        <span class="badge">📅 ${nodoFmtFecha(torneo.fecha_inicio)} – ${nodoFmtFecha(torneo.fecha_fin)}</span>
        ${torneo.inscripcion ? `<span class="badge">💵 $${Number(torneo.inscripcion).toLocaleString('es-AR')}</span>` : ''}
        <span class="pill ${estadoPillClass}">${estadoLbl}</span>
      </div>
    </div>`;

  if (torneo.solo_info && parejas.length === 0) {
    statusEl.innerHTML = `
      ${headerHtml}
      <div class="ranking-empty">
        <div class="icon">📲</div>
        <strong>Todavía no hay parejas cargadas en el sistema.</strong>
        <p>Este torneo está en modo de inscripción abierta por WhatsApp; las parejas aún no se pasaron a la app.</p>
      </div>`;
    return;
  }

  if (parejas.length === 0) {
    statusEl.innerHTML = `
      ${headerHtml}
      <div class="ranking-empty">
        <div class="icon">🎾</div>
        <strong>Todavía no hay parejas inscriptas en este torneo.</strong>
      </div>`;
    return;
  }

  const conflictivos = nodoDetectarConflictos(parejas);

  const filas = parejas.map((p, idx) => {
    const nombre = p.nombre || [p.jugador1, p.jugador2].filter(Boolean).join(' / ') || '—';
    const horario = p.horario ? nodoEscapeHtml(p.horario) : '<span class="empty-cell">Sin declarar</span>';
    const zona = (p.zona ?? null) !== null
      ? `<span class="pill pos-zona">Zona ${Number(p.zona) + 1}</span>`
      : '<span class="empty-cell">Sin asignar</span>';
    const disp = nodoRenderDisponibilidad(p.disponibilidad);
    const isConflict = conflictivos.has(idx);
    const conflictCell = isConflict
      ? '<span class="pill closed">⚠ Posible choque</span>'
      : '<span class="pill inscripto">OK</span>';
    return `
      <tr${isConflict ? ' style="background:var(--danger-bg)"' : ''}>
        <td>${idx + 1}</td>
        <td><strong>${nodoEscapeHtml(nombre)}</strong></td>
        <td>${horario}</td>
        <td>${zona}</td>
        <td class="schedule-cell">${disp}</td>
        <td>${conflictCell}</td>
      </tr>`;
  }).join('');

  statusEl.innerHTML = `
    ${headerHtml}

    <div class="kpis">
      <div class="kpi accent"><div class="val">${parejas.length}</div><div class="lbl">Parejas inscriptas</div></div>
      <div class="kpi"><div class="val">${torneo.cant_zonas ?? '-'}</div><div class="lbl">Zonas</div></div>
      <div class="kpi ${conflictivos.size ? 'nodo-danger' : 'success'}"><div class="val">${conflictivos.size}</div><div class="lbl">Posibles choques</div></div>
    </div>

    <div class="section-title">Parejas inscriptas</div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Pareja</th>
            <th>Horario declarado</th>
            <th>Zona</th>
            <th>Disponibilidad</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>${filas}</tbody>
      </table>
    </div>
    <div class="caption">"Posible choque" es una detección automática del lado del cliente (mismo horario declarado dentro de la misma zona) — no reemplaza la revisión manual del armado de partidos.</div>
  `;
}

async function buscarTorneoNodo() {
  const input = document.getElementById('nodoTorneoInput');
  const id = nodoExtractId(input.value);
  if (!id) { nodoStatusEl().innerHTML = ''; return; }

  nodoRenderLoading();

  try {
    const res = await fetch(NODO_SUPABASE_RPC_URL, {
      method: 'POST',
      headers: {
        'apikey': NODO_SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ p_id: id }),
    });

    if (!res.ok) throw new Error(`El servidor respondió con estado ${res.status}.`);

    const data = await res.json();
    if (!data || !data.torneo) {
      nodoRenderError('No existe ningún torneo de NODO con ese ID.');
      return;
    }
    nodoRenderTorneo(data);
  } catch (err) {
    nodoRenderError(err.message || 'Ocurrió un error inesperado buscando el torneo.');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('nodoTorneoInput');
  if (input) {
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') buscarTorneoNodo(); });
  }
});

/* ======================================================================
 * CALENDARIO DE TORNEOS NODO
 *
 * Usa `torneos_nodo_publicos()` (sin parámetros) — el mismo RPC que arma
 * la grilla "Torneos" de nodotorneos.vercel.app — que en una sola llamada
 * trae TODOS los torneos públicos con sus fechas, estado, campeón y (para
 * los finalizados) el detalle de cada pareja con la instancia máxima que
 * alcanzó. Para un torneo pendiente/en curso, ese detalle de parejas no
 * viene en el listado (siempre figura en 0), así que al seleccionarlo se
 * pide el detalle en vivo con el mismo RPC `torneos_nodo_publico` que ya
 * usa la búsqueda por ID de más abajo.
 * ==================================================================== */

/** Parsea 'YYYY-MM-DD' como fecha LOCAL (evita el corrimiento de un día que da `new Date('YYYY-MM-DD')`, que interpreta UTC). */
function nodoParseFechaLocal(str) {
  if (!str) return null;
  const [y, m, d] = str.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

function nodoDateKey(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function nodoCategoriaClase(categoria) {
  const c = (categoria || '').toLowerCase();
  if (c.includes('dama')) return 'damas';
  if (c.includes('caballero')) return 'caballeros';
  if (c.includes('mixto')) return 'mixto';
  return 'otro';
}

async function fetchNodoTorneos(forceRefresh = false) {
  if (nodoTorneos && !forceRefresh) { renderNodoCalendar(); return; }

  nodoCalAplicarModo();
  const grid = document.getElementById(nodoCalModo === 'lista' ? 'nodoListaTorneos' : 'nodoCalendarGrid');
  if (grid) {
    grid.innerHTML = `<div class="ranking-empty" style="grid-column:1/-1">
      <div class="icon"><span class="spinner"></span></div>
      <strong>Cargando torneos...</strong>
    </div>`;
  }

  try {
    const res = await fetch(NODO_SUPABASE_LISTA_RPC_URL, {
      method: 'POST',
      headers: { 'apikey': NODO_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: '{}',
    });
    if (!res.ok) throw new Error(`El servidor respondió con estado ${res.status}.`);
    const data = await res.json();
    nodoTorneos = Array.isArray(data) ? data : [];
    nodoCalendarLoaded = true;
    renderNodoCalendar();
  } catch (err) {
    if (grid) {
      grid.innerHTML = `<div class="error-box" style="grid-column:1/-1">
        <h3>⚠ Error</h3>
        <p>No se pudo cargar el listado de torneos de NODO: ${nodoEscapeHtml(err.message || err)}</p>
      </div>`;
    }
  }
}

function nodoCalMesAnterior() { nodoCalMonth = new Date(nodoCalMonth.getFullYear(), nodoCalMonth.getMonth() - 1, 1); renderNodoCalendar(); }
function nodoCalMesSiguiente() { nodoCalMonth = new Date(nodoCalMonth.getFullYear(), nodoCalMonth.getMonth() + 1, 1); renderNodoCalendar(); }
function nodoCalHoy() { const n = new Date(); nodoCalMonth = new Date(n.getFullYear(), n.getMonth(), 1); renderNodoCalendar(); }

function nodoCalSetModo(modo) {
  nodoCalModo = modo;
  try { localStorage.setItem('nodoCalModo', modo); } catch {}
  // Sin datos todavía (cargando o con error): se vuelve a pedir para que el estado se vea en el modo elegido.
  if (nodoTorneos) renderNodoCalendar(); else fetchNodoTorneos();
}

/** Muestra u oculta las partes del calendario / la lista según `nodoCalModo`. */
function nodoCalAplicarModo() {
  const lista = nodoCalModo === 'lista';
  document.querySelectorAll('.nodo-cal-nav').forEach((el) => el.classList.toggle('hidden', lista));
  document.getElementById('nodoCalWeekdays').classList.toggle('hidden', lista);
  document.getElementById('nodoCalendarGrid').classList.toggle('hidden', lista);
  document.getElementById('nodoListaTorneos').classList.toggle('hidden', !lista);
  document.getElementById('nodoModoCalendario').classList.toggle('active', !lista);
  document.getElementById('nodoModoLista').classList.toggle('active', lista);
}

/**
 * Lista de torneos ordenados por fecha: primero los que están por jugarse o en
 * curso (el más próximo arriba) y después los ya jugados (el más reciente arriba).
 * No depende del mes elegido en el calendario; sí del filtro de categoría.
 */
function renderNodoLista(torneos) {
  const listaEl = document.getElementById('nodoListaTorneos');
  if (!listaEl) return;

  const conFecha = torneos.filter((t) => nodoParseFechaLocal(t.fecha_inicio));
  const terminado = (t) => t.estado === 'finalizado' || t.estado === 'cancelado';
  const porFecha = (a, b) => a.fecha_inicio.localeCompare(b.fecha_inicio) || a.nombre.localeCompare(b.nombre);
  const proximos = conFecha.filter((t) => !terminado(t)).sort(porFecha);
  const jugados = conFecha.filter(terminado).sort((a, b) => porFecha(b, a));

  const fechaCorta = (f) => nodoFmtFecha(f).slice(0, 5); // dd/mm

  const item = (t) => {
    const ini = nodoParseFechaLocal(t.fecha_inicio);
    const rango = t.fecha_fin && t.fecha_fin !== t.fecha_inicio
      ? `${fechaCorta(t.fecha_inicio)} al ${fechaCorta(t.fecha_fin)}`
      : fechaCorta(t.fecha_inicio);
    const sel = t.id === nodoSelectedId ? ' selected' : '';
    const titulo = nodoEscapeHtml(t.nombre.replace(/^Liga NODO (Par|Impar) · /i, ''));
    return `
      <button type="button" class="nodo-lista-item ${nodoCategoriaClase(t.categoria)}${sel}" onclick="selectNodoTorneo('${t.id}')">
        <span class="nodo-lista-fecha">
          <strong>${ini.getDate()}</strong>
          <small>${NODO_MESES[ini.getMonth()].slice(0, 3)} ${String(ini.getFullYear()).slice(2)}</small>
        </span>
        <span class="nodo-lista-info">
          <span class="nodo-lista-titulo">${titulo}</span>
          <span class="nodo-lista-meta">${rango}${t.categoria ? ` · ${nodoEscapeHtml(t.categoria)}` : ''}</span>
          ${t.estado === 'finalizado' && t.campeon ? `<span class="nodo-lista-campeon">🏆 ${nodoEscapeHtml(t.campeon)}</span>` : ''}
        </span>
        <span class="pill ${NODO_ESTADO_PILL_CLASS[t.estado] || ''}">${nodoEscapeHtml(NODO_ESTADO_LABELS[t.estado] || t.estado || '')}</span>
      </button>`;
  };

  const seccion = (titulo, items) => items.length
    ? `<div class="nodo-lista-seccion">${titulo}</div>${items.map(item).join('')}`
    : '';

  listaEl.innerHTML = seccion('Próximos y en curso', proximos) + seccion('Jugados', jugados)
    || `<div class="ranking-empty">
      <div class="icon">🎾</div>
      <strong>No hay torneos para este filtro.</strong>
    </div>`;
}

function nodoCalFiltroChange() {
  nodoCategoriaFiltro = document.getElementById('nodoCategoriaFiltro').value;
  renderNodoCalendar();
}

/**
 * Arma la grilla de semanas (lunes a domingo) del mes en `nodoCalMonth`,
 * incluyendo días del mes anterior/siguiente para completar las filas.
 */
function renderNodoCalendar() {
  const labelEl = document.getElementById('nodoCalLabel');
  const gridEl = document.getElementById('nodoCalendarGrid');
  if (!gridEl) return;

  nodoCalAplicarModo();
  if (!nodoTorneos) return;

  const year = nodoCalMonth.getFullYear();
  const month = nodoCalMonth.getMonth();
  if (labelEl) labelEl.textContent = `${NODO_MESES[month]} ${year}`;

  const torneosFiltrados = nodoCategoriaFiltro
    ? nodoTorneos.filter((t) => t.categoria === nodoCategoriaFiltro)
    : nodoTorneos;

  if (nodoCalModo === 'lista') { renderNodoLista(torneosFiltrados); return; }

  // Indexo torneos por cada día que ocupan (fecha_inicio..fecha_fin inclusive)
  const porDia = new Map();
  torneosFiltrados.forEach((t) => {
    const ini = nodoParseFechaLocal(t.fecha_inicio);
    const fin = nodoParseFechaLocal(t.fecha_fin) || ini;
    if (!ini) return;
    for (let d = new Date(ini); d <= fin; d.setDate(d.getDate() + 1)) {
      const key = nodoDateKey(d);
      if (!porDia.has(key)) porDia.set(key, []);
      porDia.get(key).push(t);
    }
  });

  const primerDiaMes = new Date(year, month, 1);
  // getDay(): 0=domingo..6=sabado → lo paso a índice lunes=0..domingo=6
  const offsetLunes = (primerDiaMes.getDay() + 6) % 7;
  const inicioGrilla = new Date(year, month, 1 - offsetLunes);

  const hoyKey = nodoDateKey(new Date());
  const celdas = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(inicioGrilla.getFullYear(), inicioGrilla.getMonth(), inicioGrilla.getDate() + i);
    const key = nodoDateKey(d);
    const esDelMes = d.getMonth() === month;
    const torneosDia = porDia.get(key) || [];
    const visibles = torneosDia.slice(0, 3);
    const restantes = torneosDia.length - visibles.length;

    const pills = visibles.map((t) => {
      const sel = t.id === nodoSelectedId ? ' selected' : '';
      const titulo = nodoEscapeHtml(t.nombre.replace(/^Liga NODO (Par|Impar) · /i, ''));
      return `<button type="button" class="nodo-cal-pill ${nodoCategoriaClase(t.categoria)}${sel}" onclick="selectNodoTorneo('${t.id}')" title="${nodoEscapeHtml(t.nombre)}">${titulo}</button>`;
    }).join('');

    celdas.push(`
      <div class="nodo-cal-cell${esDelMes ? '' : ' other-month'}">
        <div class="nodo-cal-date${key === hoyKey ? ' today' : ''}">${d.getDate()}</div>
        <div class="nodo-cal-pills">
          ${pills}
          ${restantes > 0 ? `<div class="nodo-cal-more">+${restantes}</div>` : ''}
        </div>
      </div>`);
  }

  gridEl.innerHTML = celdas.join('');

  if (torneosFiltrados.length === 0) {
    gridEl.innerHTML = `<div class="ranking-empty" style="grid-column:1/-1">
      <div class="icon">🎾</div>
      <strong>No hay torneos para este filtro.</strong>
    </div>`;
  }
}

/**
 * Selecciona un torneo (desde el calendario o, más adelante, desde otra
 * vista) y muestra su detalle abajo: parejas inscriptas en vivo si está
 * pendiente/en curso, o el resultado (campeón + instancia de cada pareja)
 * si ya se jugó, usando lo que ya trae el listado sin pegarle de nuevo al
 * servidor.
 */
async function selectNodoTorneo(id) {
  nodoSelectedId = id;
  renderNodoCalendar(); // repinta para resaltar la pastilla elegida

  const torneo = (nodoTorneos || []).find((t) => t.id === id);
  if (!torneo) { nodoRenderError('No se encontró ese torneo en el listado.'); return; }

  if (torneo.estado === 'finalizado' || torneo.estado === 'cancelado') {
    nodoRenderResultado(torneo);
  } else {
    nodoRenderLoading();
    try {
      const res = await fetch(NODO_SUPABASE_RPC_URL, {
        method: 'POST',
        headers: { 'apikey': NODO_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_id: id }),
      });
      if (!res.ok) throw new Error(`El servidor respondió con estado ${res.status}.`);
      const data = await res.json();
      if (!data || !data.torneo) { nodoRenderError('No existe ningún torneo de NODO con ese ID.'); return; }
      nodoRenderTorneo(data);
    } catch (err) {
      nodoRenderError(err.message || 'Ocurrió un error inesperado buscando el torneo.');
    }
  }

  nodoStatusEl().scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Pinta el resultado de un torneo ya finalizado (o cancelado) usando sólo
 * los datos que ya vinieron en el listado de torneos_nodo_publicos(): no
 * hace falta pedir el detalle en vivo porque un torneo terminado no cambia.
 */
function nodoRenderResultado(torneo) {
  const estadoKey = (torneo.estado || '').trim();
  const estadoLbl = NODO_ESTADO_LABELS[estadoKey] || estadoKey;
  const estadoPillClass = NODO_ESTADO_PILL_CLASS[estadoKey] || '';
  const statusEl = nodoStatusEl();

  const headerHtml = `
    <div class="header">
      <h1>🏆 ${nodoEscapeHtml(torneo.nombre || 'Torneo')}</h1>
      <div class="meta">
        ${torneo.categoria ? `<span class="badge">${nodoEscapeHtml(torneo.categoria)}</span>` : ''}
        <span class="badge">📅 ${nodoFmtFecha(torneo.fecha_inicio)} – ${nodoFmtFecha(torneo.fecha_fin)}</span>
        ${torneo.premio ? `<span class="badge">🏅 ${nodoEscapeHtml(torneo.premio)}</span>` : ''}
        <span class="pill ${estadoPillClass}">${estadoLbl}</span>
      </div>
    </div>`;

  if (estadoKey === 'cancelado') {
    statusEl.innerHTML = `
      ${headerHtml}
      <div class="ranking-empty">
        <div class="icon">🚫</div>
        <strong>Este torneo fue cancelado.</strong>
      </div>`;
    return;
  }

  const duplas = Array.isArray(torneo.duplas) ? torneo.duplas : [];
  if (duplas.length === 0) {
    statusEl.innerHTML = `
      ${headerHtml}
      <div class="ranking-empty">
        <div class="icon">🎾</div>
        <strong>No hay datos de parejas disponibles para este torneo.</strong>
      </div>`;
    return;
  }

  // [jugador1, jugador2, instanciaAlcanzada, {instancia: puntos, ...}]
  const filas = duplas.map(([j1, j2, instancia, puntosObj]) => {
    const rank = NODO_INSTANCE_ORDER.indexOf((instancia || '').toLowerCase());
    const puntos = puntosObj && typeof puntosObj === 'object'
      ? Object.values(puntosObj).reduce((s, v) => s + (Number(v) || 0), 0)
      : 0;
    return { j1, j2, instancia, rank: rank === -1 ? 999 : rank, puntos };
  }).sort((a, b) => a.rank - b.rank || b.puntos - a.puntos);

  const campeonNorm = (torneo.campeon || '').trim().toLowerCase();

  const filasHtml = filas.map((f, idx) => {
    const nombre = [f.j1, f.j2].filter(Boolean).join(' / ');
    const esCampeon = campeonNorm && nombre.trim().toLowerCase() === campeonNorm;
    const instLbl = NODO_INSTANCE_LABELS[(f.instancia || '').toLowerCase()] || f.instancia || '—';
    const instPillClass = esCampeon ? 'pos-campeon' : (positionPillClass ? positionPillClass(instLbl) : '');
    return `
      <tr${esCampeon ? ' style="background:var(--gold-bg)"' : ''}>
        <td>${idx + 1}</td>
        <td><strong>${nodoEscapeHtml(nombre)}</strong>${esCampeon ? ' 🏆' : ''}</td>
        <td><span class="pill ${instPillClass}">${nodoEscapeHtml(instLbl)}</span></td>
        <td>${f.puntos}</td>
      </tr>`;
  }).join('');

  statusEl.innerHTML = `
    ${headerHtml}

    ${torneo.campeon ? `
      <div class="ranking-empty" style="background:var(--gold-bg);border:1px solid rgba(240,180,41,0.35)">
        <div class="icon">🏆</div>
        <strong style="color:var(--gold)">Campeón: ${nodoEscapeHtml(torneo.campeon)}</strong>
      </div>` : ''}

    <div class="kpis">
      <div class="kpi accent"><div class="val">${torneo.parejas ?? filas.length}</div><div class="lbl">Parejas inscriptas</div></div>
      <div class="kpi"><div class="val">${Array.isArray(torneo.jugadores) ? torneo.jugadores.length : '-'}</div><div class="lbl">Jugadores distintos</div></div>
    </div>

    <div class="section-title">Resultado</div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Pareja</th>
            <th>Instancia alcanzada</th>
            <th>Puntos</th>
          </tr>
        </thead>
        <tbody>${filasHtml}</tbody>
      </table>
    </div>
  `;
}
