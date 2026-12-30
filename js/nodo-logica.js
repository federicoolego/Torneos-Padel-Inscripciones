/**
 * Arma un torneo FINALIZADO de NODO a partir de los partidos guardados
 * (respuesta del RPC torneos_nodo_publico). No recalcula el cuadro a partir
 * del formato: usa quién jugó contra quién, así no depende del sistema del torneo.
 */
const NodoLogica = (() => {
  const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const INSTANCIAS = { zonas: 'Zonas', '16avos': '16avos', octavos: 'Octavos', cuartos: 'Cuartos', semifinal: 'Semifinal', final: 'Final' };
  const nombreInstancia = (i) => INSTANCIAS[i] || i;
  const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const dos = (n) => String(n).padStart(2, '0');
  const diaCorto = (f) => { const d = new Date(`${f}T12:00:00`); return `${DIAS[d.getDay()]} ${dos(d.getDate())}/${dos(d.getMonth() + 1)}`; };
  const rangoFechas = (a, b) => (!a ? '' : !b || a === b ? diaCorto(a) : `${diaCorto(a)} al ${diaCorto(b)}`);
  const textoHorario = (h) => [h.fecha && diaCorto(h.fecha), h.hora].filter(Boolean).join(' · ') || 'A confirmar';
  const nombrePropio = (t) => String(t || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('es')
    .replace(/(^|[\s-])(\p{L})/gu, (_, s, l) => s + l.toLocaleUpperCase('es'));

  const FORMATOS = {
    mejor_de_3: 'al mejor de 3 sets', mejor_de_3_stb: 'al mejor de 3 sets, el 3ro es super tiebreak a 11',
    americano_7: 'americano a 7 games', americano_9: 'americano a 9 games',
  };
  function textoFormatos(instancias, jugadas) {
    const grupos = [];
    for (const i of Object.keys(INSTANCIAS)) {
      const f = (instancias.find((x) => x.instancia === i) || {}).formato;
      if (!jugadas.has(i) || !f) continue;
      const u = grupos[grupos.length - 1];
      if (u && u.f === f) u.n.push(INSTANCIAS[i]); else grupos.push({ f, n: [INSTANCIAS[i]] });
    }
    return grupos.map(({ f, n }) => `${n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}` : n[0]}: ${FORMATOS[f] || f}.`).join(' ');
  }

  /** Un set es [gamesA, gamesB] o [gamesA, gamesB, tiebreakA, tiebreakB]. */
  function sumar(fila, partido, esA, superTb) {
    const yo = esA ? 0 : 1, otro = 1 - yo;
    fila.pj++;
    if (partido.ganador === fila.id) fila.pg++;
    if (partido.wo) {
      const [sets, games] = partido.americano ? [1, partido.americano] : [2, 12];
      if (partido.ganador === fila.id) { fila.sf += sets; fila.gf += games; } else { fila.sc += sets; fila.gc += games; }
      return;
    }
    partido.sets.forEach((s, i) => {
      const gano = s[yo] > s[otro];
      if (gano) fila.sf++; else fila.sc++;
      // el super tiebreak (3er set) cuenta como un game para el que lo gana
      if (superTb && i === 2) { if (gano) fila.gf++; else fila.gc++; }
      else { fila.gf += s[yo]; fila.gc += s[otro]; }
      if (s.length > 3) fila.tb += s[2 + yo] - s[2 + otro];
    });
  }

  function ordenarZona(filas, partidos, manual) {
    const entre = (x, y) => partidos.find((p) => [p.a, p.b].includes(x.id) && [p.a, p.b].includes(y.id))?.ganador;
    const num = (x, y) => (y.sf - y.sc) - (x.sf - x.sc) || (y.gf - y.gc) - (x.gf - x.gc) || y.gf - x.gf || y.tb - x.tb;
    const duelo = (g) => (g.length === 2 && entre(g[0], g[1]) === g[1].id ? [g[1], g[0]] : g);
    const out = [];
    for (const pg of [...new Set(filas.map((f) => f.pg))].sort((a, b) => b - a)) {
      const g = filas.filter((f) => f.pg === pg);
      if (g.length < 3) { out.push(...duelo(g)); continue; }
      g.sort(num);
      for (let i = 0, j; i < g.length; i = j) {
        for (j = i + 1; j < g.length && num(g[i], g[j]) === 0; j++);
        const sub = g.slice(i, j);
        if (sub.length > 2 && manual) sub.sort((x, y) => manual.indexOf(x.id) - manual.indexOf(y.id));
        out.push(...duelo(sub));
      }
    }
    return out;
  }

  function armar(data) {
    const t = data.torneo;
    const parejas = [...(data.parejas || [])].sort((a, b) => a.orden - b.orden)
      .map((p) => ({ id: p.id, zona: p.zona, posicion: p.posicion, nombre: `${nombrePropio(p.jugador1)} / ${nombrePropio(p.jugador2)}` }));
    const nombre = new Map(parejas.map((p) => [p.id, p.nombre]));
    const desempates = t.desempates || {};
    const sistema = desempates._sistema || {};
    const formato = (i) => ((data.instancias || []).find((x) => x.instancia === i) || {}).formato;

    const partidos = (data.partidos || []).filter((m) => m.pareja_a && m.pareja_b).map((m) => {
      const zona = m.clave[0] === 'Z';
      const [x, y] = m.clave.slice(1).split('-').map(Number);
      const f = formato(zona ? 'zonas' : m.instancia) || '';
      const jugado = !!(m.sets?.length || m.wo);
      return {
        zona: zona ? x : null, ronda: zona ? null : x, numero: y,
        instancia: zona ? 'zonas' : m.instancia,
        a: m.pareja_a, b: m.pareja_b, etiquetaA: nombre.get(m.pareja_a) || '—', etiquetaB: nombre.get(m.pareja_b) || '—',
        sets: m.sets || [], wo: m.wo, jugado, ganador: m.ganador,
        superTb: f === 'mejor_de_3_stb', americano: f.startsWith('americano_') ? Number(f.split('_')[1]) : 0,
        h: { fecha: m.fecha || '', hora: m.hora ? m.hora.slice(0, 5) : '' },
      };
    });

    const nZonas = Math.max(t.cant_zonas || 0, ...parejas.map((p) => (p.zona ?? -1) + 1));
    const zonas = Array.from({ length: nZonas }, (_, zi) => {
      const suyos = partidos.filter((p) => p.zona === zi).sort((a, b) => a.numero - b.numero);
      let filas = parejas.filter((p) => p.zona === zi).sort((a, b) => a.posicion - b.posicion)
        .map((p) => ({ id: p.id, zona: zi, pj: 0, pg: 0, sf: 0, sc: 0, gf: 0, gc: 0, tb: 0 }));
      for (const p of suyos.filter((q) => q.jugado)) {
        for (const f of filas) if (f.id === p.a || f.id === p.b) sumar(f, p, f.id === p.a, p.superTb);
      }
      const porId = (id) => filas.find((f) => f.id === id);
      if (filas.length === 4 && suyos.length === 4) {
        // zona con ganadores y perdedores: el 3er partido define 1° y 2°; el 4to, 3° y 4°
        const orden = [suyos[2], suyos[3]].flatMap((p) => (p.ganador === p.a ? [p.a, p.b] : [p.b, p.a]));
        filas = orden.map(porId);
      } else {
        filas = ordenarZona(filas, suyos.filter((q) => q.jugado), desempates[String(zi)]);
      }
      return { zona: zi, filas, partidos: suyos, jugados: suyos.filter((p) => p.jugado).length };
    });

    // playoff: las rondas salen de los partidos; los "pasa directo", del cuadro + la ronda siguiente
    const cruces = partidos.filter((p) => p.ronda);
    const ultima = Math.max(0, ...cruces.map((p) => p.ronda));
    const playoff = [];
    for (let r = 1; r <= ultima; r++) {
      const ronda = cruces.filter((p) => p.ronda === r);
      if (r === 1 && ultima > 1) {
        (t.cuadro || []).forEach(([sa, sb], i) => {
          const sig = cruces.find((p) => p.ronda === 2 && p.numero === Math.floor(i / 2) + 1);
          if ((sa && sb) || !sig || ronda.some((p) => p.numero === i + 1)) return;
          const id = i % 2 === 0 ? sig.a : sig.b;
          ronda.push({ bye: true, ronda: 1, numero: i + 1, instancia: null, a: id, b: null, etiquetaA: nombre.get(id) || '—', ganador: id });
        });
      }
      ronda.sort((a, b) => a.numero - b.numero);
      const inst = ronda.find((p) => p.instancia)?.instancia;
      playoff.push({ instancia: inst, titulo: nombreInstancia(inst), partidos: ronda });
    }

    // ranking entre zonas (solo en torneos donde pasan los mejores primeros)
    const rankings = !sistema.mejoresPrimeros ? [] : [0, 1].map((pos) => zonas
      .map((z) => z.filas[pos]).filter(Boolean)
      .sort((a, b) => b.pg - a.pg || (b.gf - b.gc) - (a.gf - a.gc) || b.gf - a.gf || b.tb - a.tb));

    const jugadas = new Set(partidos.map((p) => p.instancia));
    const clasificados = new Set(cruces.flatMap((p) => [p.a, p.b]));
    const final = playoff[playoff.length - 1]?.partidos[0];
    return {
      torneo: t, parejas, zonas, playoff, rankings, clasificados, partidos,
      mejoresPrimeros: sistema.mejoresPrimeros || 0,
      // manda el resultado de la final: el campo `campeon` guardado puede quedar desactualizado
      campeon: (final?.instancia === 'final' && nombre.get(final.ganador)) || t.campeon || '',
      formatos: textoFormatos(data.instancias || [], jugadas),
      nombre: (id) => nombre.get(id) || '—',
    };
  }

  return { LETRAS, armar, nombreInstancia, rangoFechas, textoHorario };
})();
