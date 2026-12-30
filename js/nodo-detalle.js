/**
 * Detalle de un torneo FINALIZADO de NODO, con el mismo formato que la página
 * pública (nodotorneos.vercel.app): encabezado, campeones y las pestañas
 * Zonas / Partidos / Playoff. Es una réplica de src/pages/publico/Torneo.tsx
 * de Torneos-Nodo; el cálculo sale de js/nodo-logica.js (global NodoLogica).
 */
(function () {
  const PUBLICA = 'https://nodotorneos.vercel.app/#/torneo/';

  const ICONOS = {
    trophy: '<path d="M10 14.66V17a1 1 0 0 1-1 1 2 2 0 0 0-2 2v2"/><path d="M14 14.66V17a1 1 0 0 0 1 1 2 2 0 0 1 2 2v2"/><path d="M17.916 10H19.5A2.5 2.5 0 0 0 22 7.5V5a1 1 0 0 0-1-1h-3"/><path d="M4 22h16"/><path d="M6 9a6 6 0 0 0 12 0V3a1 1 0 0 0-1-1H7a1 1 0 0 0-1 1z"/><path d="M6.084 10H4.5A2.5 2.5 0 0 1 2 7.5V5a1 1 0 0 1 1-1h3"/>',
    search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    calendar: '<path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M8 13h.01"/><path d="M12 13h.01"/><path d="M16 13h.01"/><path d="M8 17h.01"/><path d="M12 17h.01"/><path d="M16 17h.01"/>',
    users: '<path d="M14 22v-1a3 3 0 0 0-3-3H5a3 3 0 0 0-3 3v1"/><path d="M22 16v-1a3 3 0 0 0-3-3h-4"/><circle cx="16" cy="5" r="3"/><circle cx="8" cy="11" r="3"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>',
    link: '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
  };
  const icono = (n, clase = '') =>
    `<svg class="nx-ico ${clase}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[n]}</svg>`;

  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const normalizar = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const coincide = (texto, q) => !!q && normalizar(texto).includes(q);

  let actual = null; // { t, pestana, busqueda }  (t = NodoLogica.armar(data))

  // ---------------------------------------------------------------- zonas
  function tablaZona(z, q) {
    const { t } = actual;
    const terminada = z.partidos.length > 0 && z.jugados === z.partidos.length;
    const filas = z.filas.map((f, i) => {
      const n = t.nombre(f.id);
      return `<tr class="${t.clasificados.has(f.id) ? 'nx-clasifica' : ''}">
        <td class="nx-pos">${i + 1}</td>
        <td class="nx-pareja ${coincide(n, q) ? 'nx-hit' : ''}">${esc(n)}</td>
        <td>${f.pj}</td><td class="nx-pg">${f.pg}</td><td>${f.sf}-${f.sc}</td><td>${f.gf}-${f.gc}</td>
      </tr>`;
    }).join('');
    const pasan = z.filas.length === 4 ? 3 : 2;
    return `<section class="nx-card">
      <header class="nx-zona-head"><h2>Zona ${NodoLogica.LETRAS[z.zona]}</h2><span>${terminada ? 'Terminada' : `${z.jugados} de ${z.partidos.length} partidos`}</span></header>
      <div class="nx-scroll"><table>
        <thead><tr><th>#</th><th class="nx-izq">Pareja</th><th>PJ</th><th>PG</th><th>Sets</th><th>Games</th></tr></thead>
        <tbody>${filas}</tbody>
      </table></div>
      ${terminada && !t.mejoresPrimeros ? `<p class="nx-nota">Clasifican ${pasan} ${pasan === 3 ? '(zona de 4)' : ''} al playoff.</p>` : ''}
    </section>`;
  }

  // ---------------------------------------------------------------- ranking entre zonas
  function tablaRanking(filas, pos, q) {
    const { t } = actual;
    const signo = (n) => (n > 0 ? `+${n}` : String(n));
    const cuerpo = filas.map((f, i) => {
      const n = t.nombre(f.id);
      return `<tr class="${pos === 0 && i < t.mejoresPrimeros ? 'nx-clasifica' : ''}">
        <td class="nx-pos">${i + 1}</td>
        <td class="nx-pareja ${coincide(n, q) ? 'nx-hit' : ''}">${esc(n)}</td>
        <td>${NodoLogica.LETRAS[f.zona]}</td><td class="nx-pg">${f.pg}</td><td class="nx-pg">${signo(f.gf - f.gc)}</td>
        <td>${f.gf}-${f.gc}</td><td>${f.tb ? signo(f.tb) : '–'}</td>
      </tr>`;
    }).join('');
    const nota = pos === 0 ? `Pasan los ${t.mejoresPrimeros} mejores 1°.` : 'Los 2° no clasifican: es solo informativo.';
    return `<section class="nx-card">
      <header class="nx-zona-head"><h2>Ranking de ${pos === 0 ? 'primeros' : 'segundos'}</h2><span>Definido</span></header>
      <div class="nx-scroll"><table>
        <thead><tr><th>#</th><th class="nx-izq">Pareja</th><th>Zona</th><th>PG</th><th>Dif.</th><th>Games</th><th>TB</th></tr></thead>
        <tbody>${cuerpo}</tbody>
      </table></div>
      <p class="nx-nota">${nota} Orden: partidos ganados, diferencia de games, games a favor, diferencia de puntos de tiebreak y sorteo.</p>
    </section>`;
  }

  // ---------------------------------------------------------------- partidos
  function marcador(p) {
    if (!p.jugado) return '<span class="nx-badge">A jugar</span>';
    if (p.wo) return '<span class="nx-badge nx-pelota">W.O.</span>';
    const tbs = p.sets.filter((s) => s.length > 3).map((s) => `${s[2]}-${s[3]}`);
    return `<div class="nx-sets">${p.sets.map(([x, y]) =>
      `<span><b class="${x > y ? 'g' : ''}">${x}</b><b class="${y > x ? 'g' : ''}">${y}</b></span>`).join('')}${
      tbs.length ? `<em>TB ${tbs.join(' · ')}</em>` : ''}</div>`;
  }

  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const tituloDia = (f) => {
    const d = new Date(`${f}T12:00:00`);
    return `${DIAS[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  };

  function filaPartido(p, q) {
    const { h, jugado } = p;
    const grupo = p.zona === null ? NodoLogica.nombreInstancia(p.instancia) : `Zona ${NodoLogica.LETRAS[p.zona]}`;
    const lado = (id, etiqueta) => {
      const clase = jugado && id === p.ganador ? 'nx-gano' : jugado ? 'nx-perdio' : '';
      return `<span class="nx-lado ${clase} ${coincide(etiqueta, q) ? 'nx-hit' : ''}">${esc(etiqueta)}</span>`;
    };
    return `<li class="nx-partido ${jugado ? 'nx-jugado' : ''}">
      <div class="nx-cuando"><span class="nx-hora">${h.hora ? `${h.hora} hs` : 'A confirmar'}</span><span>${grupo}</span></div>
      <div class="nx-lados">${lado(p.a, p.etiquetaA)}<span class="nx-vs">vs</span>${lado(p.b, p.etiquetaB)}</div>
      ${marcador(p)}
    </li>`;
  }

  /** Como la app pública: un bloque por día y, dentro, los partidos por horario (con su zona o instancia). */
  function partidos(q) {
    const todos = actual.t.partidos.filter((p) => !q || coincide(p.etiquetaA, q) || coincide(p.etiquetaB, q));
    if (!actual.t.partidos.length) return vacio('Todavía no hay partidos');
    if (!todos.length) return vacio('No encontramos partidos con ese nombre');
    // a igual horario: primero las zonas (A, B, C…) y después el playoff
    const clave = (p) => `${p.h.fecha || '9999'} ${p.h.hora || '99'} ${p.zona === null ? `1${p.ronda}` : `0${String(p.zona).padStart(2, '0')}`} ${p.numero}`;
    todos.sort((a, b) => clave(a).localeCompare(clave(b)));
    const dias = new Map();
    for (const p of todos) {
      if (!dias.has(p.h.fecha)) dias.set(p.h.fecha, []);
      dias.get(p.h.fecha).push(p);
    }
    return [...dias].map(([dia, lista]) => `<section class="nx-card">
      <h2 class="nx-grupo">${dia ? tituloDia(dia) : 'A confirmar'}</h2>
      <ul>${lista.map((p) => filaPartido(p, q)).join('')}</ul>
    </section>`).join('');
  }

  // ---------------------------------------------------------------- playoff
  function cajaCruce(p, q) {
    const fila = (k) => {
      const id = k === 0 ? p.a : p.b;
      const etiqueta = k === 0 ? p.etiquetaA : p.etiquetaB;
      const gano = id === p.ganador;
      const sets = p.jugado && !p.wo ? p.sets.map((s) => s[k]) : [];
      const clase = gano ? 'nx-gano' : p.jugado ? 'nx-perdio' : '';
      return `<div class="nx-fila ${gano ? 'nx-fila-gano' : ''}">
        <span class="nx-nombre ${clase} ${coincide(etiqueta, q) ? 'nx-hit' : ''}">${esc(etiqueta)}</span>
        ${sets.map((v, i) => `<span class="nx-set ${v > p.sets[i][1 - k] ? 'g' : ''}">${v}</span>`).join('')}
        ${p.wo && gano ? '<span class="nx-wo">W.O.</span>' : ''}
      </div>`;
    };
    if (p.bye) return `<div class="nx-bye">${fila(0)}<p>Pasa directo</p></div>`;
    return `<div class="nx-cruce ${p.instancia === 'final' ? 'nx-final' : p.jugado ? 'nx-cruce-jugado' : ''}">
      <p class="nx-cruce-hora">${NodoLogica.textoHorario(p.h)}</p>${fila(0)}<div class="nx-sep"></div>${fila(1)}
    </div>`;
  }

  function cuadro(q) {
    const rondas = actual.t.playoff;
    if (!rondas.length) return vacio('El playoff todavía no está armado');
    const alto = Math.max(rondas[0].partidos.length * 118, 240);
    return `<div class="nx-card nx-cuadro"><div class="nx-rondas" style="min-width:${rondas.length * 236}px">
      ${rondas.map((r) => `<div class="nx-ronda">
        <p class="nx-ronda-titulo">${r.titulo}</p>
        <div class="nx-ronda-cruces" style="min-height:${alto}px">${r.partidos.map((p) => cajaCruce(p, q)).join('')}</div>
      </div>`).join('')}
    </div></div>`;
  }

  // ---------------------------------------------------------------- pantalla
  const vacio = (t) => `<div class="nx-empty">${t}</div>`;

  function pintarPestana() {
    const { t, pestana, busqueda } = actual;
    const q = normalizar(busqueda);
    const el = document.getElementById('nxContenido');
    el.className = pestana === 'zonas' || pestana === 'ranking' ? 'nx-grid' : 'nx-stack';
    el.innerHTML = pestana === 'zonas'
      ? (t.zonas.length ? t.zonas.map((z) => tablaZona(z, q)).join('') : vacio('Las zonas todavía no están armadas'))
      : pestana === 'ranking' ? t.rankings.map((r, i) => tablaRanking(r, i, q)).join('')
      : pestana === 'partidos' ? partidos(q) : cuadro(q);
    document.querySelectorAll('.nx-tab').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === pestana)));
    document.getElementById('nxLimpiar').classList.toggle('hidden', !busqueda);
  }

  /** `data` = respuesta del RPC torneos_nodo_publico. Dibuja el torneo dentro de `destino`. */
  window.nodoRenderFinalizado = function (data, destino) {
    const L = NodoLogica;
    const t = L.armar(data);
    const cat = data.torneo;
    actual = { t, pestana: 'zonas', busqueda: '' };

    const estado = cat.estado === 'finalizado' ? 'Finalizado' : cat.estado;
    const formato = [(cat.observacion || '').trim(), t.formatos].filter(Boolean).join(' · ');
    const campeon = t.campeon;
    const catClase = cat.categoria.toLowerCase();

    destino.innerHTML = `<div class="nx">
      <div class="nx-barra"><img src="img/logo-nodo.webp" alt="NODO"><span>NODO Club de Pádel &amp; Co</span></div>
      <div class="nx-body">
        <div class="nx-head">
          <div class="nx-badges">
            <span class="nx-badge nx-${catClase}">${esc(cat.categoria)}</span>
            <span class="nx-badge nx-verde">${estado}</span>
          </div>
          <h1>${esc(cat.nombre)}</h1>
          <div class="nx-datos">
            ${cat.fecha_inicio ? `<span>${icono('calendar')}${L.rangoFechas(cat.fecha_inicio, cat.fecha_fin)}</span>` : ''}
            <span>${icono('users')}${t.parejas.length} parejas</span>
            ${cat.inscripcion ? `<span>${icono('ticket')}Inscripción $${Number(cat.inscripcion).toLocaleString('es-AR')} por jugador</span>` : ''}
            ${cat.premio ? `<span>${icono('trophy')}Premio: ${esc(cat.premio)}</span>` : ''}
          </div>
          ${formato ? `<p class="nx-formato">${icono('info')}<span>${esc(formato)}</span></p>` : ''}
          <div class="nx-acciones">
            <button type="button" id="nxCompartir" class="nx-btn-compartir">${icono('share')}Compartir</button>
            <button type="button" id="nxCopiar" class="nx-btn-copiar">${icono('link')}Copiar link</button>
          </div>
        </div>
        ${campeon ? `<div class="nx-campeon">${icono('trophy')}<div><p class="nx-campeon-lbl">Campeones</p><p class="nx-campeon-nombre">${esc(campeon)}</p></div></div>` : ''}
        <label class="nx-buscar">${icono('search')}
          <input type="text" id="nxBuscar" placeholder="¿Dónde juego? Buscá tu nombre o apellido" aria-label="Buscar jugador" autocomplete="off" spellcheck="false">
          <button type="button" id="nxLimpiar" class="hidden" aria-label="Limpiar búsqueda">${icono('x')}</button>
        </label>
        <div class="nx-tabs" role="tablist">
          ${[['zonas', 'Zonas'], ...(t.rankings.length ? [['ranking', 'Ranking']] : []), ['partidos', 'Partidos'], ['playoff', 'Playoff']].map(([id, lbl]) =>
            `<button type="button" role="tab" class="nx-tab" data-tab="${id}">${lbl}</button>`).join('')}
        </div>
        <div id="nxContenido"></div>
      </div>
    </div>`;

    const input = document.getElementById('nxBuscar');
    input.addEventListener('input', () => { actual.busqueda = input.value; pintarPestana(); });
    document.getElementById('nxLimpiar').addEventListener('click', () => { input.value = actual.busqueda = ''; pintarPestana(); });
    destino.querySelectorAll('.nx-tab').forEach((b) => b.addEventListener('click', () => { actual.pestana = b.dataset.tab; pintarPestana(); }));

    const url = PUBLICA + cat.id;
    const texto = `${cat.nombre} · Torneos NODO`;
    document.getElementById('nxCompartir').addEventListener('click', async () => {
      if (navigator.share) { try { await navigator.share({ title: cat.nombre, text: texto, url }); } catch { /* canceló */ } return; }
      window.open(`https://wa.me/?text=${encodeURIComponent(`${texto}\n${url}`)}`, '_blank');
    });
    const copiar = document.getElementById('nxCopiar');
    copiar.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(url);
        copiar.innerHTML = `${icono('check')}Copiado`;
        setTimeout(() => { copiar.innerHTML = `${icono('link')}Copiar link`; }, 2000);
      } catch { prompt('Copiá el link:', url); }
    });

    pintarPestana();
  };
})();
