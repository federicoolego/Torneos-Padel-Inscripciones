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
