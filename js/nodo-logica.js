// GENERADO a partir del código de Torneos-Nodo (src/lib/torneo.ts, resultados.ts y desdeFilas de almacen.ts).
// Misma lógica de zonas, partidos y playoff que la app pública. No editar a mano.
var NodoLogica = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // entry.ts
  var entry_exports = {};
  __export(entry_exports, {
    LETRAS: () => LETRAS,
    desdeFilas: () => desdeFilas,
    estadoTorneo: () => estadoTorneo,
    formatoPesos: () => formatoPesos,
    instanciasDelTorneo: () => instanciasDelTorneo,
    nombreEstado: () => nombreEstado,
    nombreInstancia: () => nombreInstancia,
    rangoFechas: () => rangoFechas,
    resolverTorneo: () => resolverTorneo,
    textoFormatos: () => textoFormatos,
    textoHorario: () => textoHorario
  });

  // torneo.ts
  var CATEGORIAS = ["Damas", "Caballeros", "Mixto"];
  var CATEGORIA_DEFECTO = "Damas";
  var esCategoriaTorneo = (v) => CATEGORIAS.includes(v);
  var ESTADOS = [
    { id: "en_curso", nombre: "En curso" },
    { id: "pendiente", nombre: "Pendiente" },
    { id: "finalizado", nombre: "Finalizado" },
    { id: "cancelado", nombre: "Cancelado" }
  ];
  var nombreEstado = (e) => ESTADOS.find((x) => x.id === e)?.nombre ?? e;
  var INSTANCIAS = [
    { id: "zonas", nombre: "Zonas" },
    { id: "16avos", nombre: "16avos" },
    { id: "octavos", nombre: "Octavos" },
    { id: "cuartos", nombre: "Cuartos" },
    { id: "semifinal", nombre: "Semifinal" },
    { id: "final", nombre: "Final" }
  ];
  var nombreInstancia = (i) => INSTANCIAS.find((x) => x.id === i)?.nombre ?? i;
  var FORMATOS_DEFECTO = {
    zonas: "americano_9",
    "16avos": "americano_9",
    octavos: "americano_9",
    cuartos: "americano_9",
    semifinal: "mejor_de_3_stb",
    final: "mejor_de_3_stb"
  };
  var LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  function normalizar(c) {
    const previa = c.categoria;
    const legado = typeof previa === "string" && previa.trim() && !esCategoriaTorneo(previa) ? previa.trim() : "";
    return {
      ...c,
      torneo: [c.torneo, legado].map((x) => x?.trim()).filter(Boolean).join(" - "),
      categoria: esCategoriaTorneo(previa) ? previa : CATEGORIA_DEFECTO,
      fechaInicio: c.fechaInicio ?? "",
      fechaFin: c.fechaFin ?? "",
      observacion: c.observacion ?? "",
      inscripcion: c.inscripcion ?? "",
      premio: c.premio ?? "",
      horariosZona: c.horariosZona ?? {},
      horariosPlayoff: c.horariosPlayoff ?? {},
      formatos: { ...FORMATOS_DEFECTO, ...c.formatos ?? {} },
      resultadosZona: c.resultadosZona ?? {},
      resultadosPlayoff: c.resultadosPlayoff ?? {},
      desempates: c.desempates ?? {},
      publicado: c.publicado ?? false,
      soloInfo: c.soloInfo ?? false,
      cancelado: c.cancelado ?? false
    };
  }
  var formatoPesos = (v) => v ? `$${Number(v).toLocaleString("es-AR")}` : "";
  function nombrePropio(t) {
    return t.trim().replace(/\s+/g, " ").toLocaleLowerCase("es").replace(/(^|[\s-])(\p{L})/gu, (_, sep, l) => sep + l.toLocaleUpperCase("es"));
  }
  function partidosDeZona(zona, zi, nombre) {
    const n = (i) => nombre(zona[i]);
    const p = (numero, titulo, codigo, a, b) => ({ key: `${zi}-${numero}`, zona: zi, numero, titulo, codigo, a, b });
    if (zona.length === 3) {
      return [p(1, "Partido 1", "1 v 2", n(0), n(1)), p(2, "Partido 2", "1 v 3", n(0), n(2)), p(3, "Partido 3", "2 v 3", n(1), n(2))];
    }
    if (zona.length === 4) {
      return [
        p(1, "Partido 1", "1 v 4", n(0), n(3)),
        p(2, "Partido 2", "2 v 3", n(1), n(2)),
        p(3, "Ganadores", "G v G", "Ganador P1", "Ganador P2"),
        p(4, "Perdedores", "P v P", "Perdedor P1", "Perdedor P2")
      ];
    }
    return [];
  }
  var etiquetaSlot = (s) => `${s.pos}° Zona ${LETRAS[s.zona]}`;
  function clasificados(zonas) {
    const out = [];
    for (const pos of [1, 2, 3]) {
      zonas.forEach((z, zi) => {
        const cupo = z.length === 4 ? 3 : 2;
        if (pos <= cupo) out.push({ key: `${zi}:${pos}`, zona: zi, pos, label: etiquetaSlot({ zona: zi, pos }) });
      });
    }
    return out;
  }
  function tamCuadro(q) {
    let b = 2;
    while (b < q) b *= 2;
    return b;
  }
  var FASES = { 2: "Final", 4: "Semifinal", 8: "Cuartos", 16: "Octavos", 32: "16avos" };
  var nombreFase = (tamRonda) => FASES[tamRonda] ?? `Ronda de ${tamRonda}`;
  var INSTANCIA_DE_TAM = { 2: "final", 4: "semifinal", 8: "cuartos", 16: "octavos", 32: "16avos" };
  var instanciaDeTam = (tamRonda) => INSTANCIA_DE_TAM[tamRonda] ?? "16avos";
  var instanciaDeRonda = (partidosPrimera, ronda) => instanciaDeTam(partidosPrimera * 2 / 2 ** (ronda - 1));
  function erroresCuadro(cruces, zonas) {
    const cl = clasificados(zonas);
    const b = tamCuadro(cl.length);
    const err = [];
    if (cruces.length !== b / 2) return [`El cuadro tiene que tener ${b / 2} partidos.`];
    const planos = cruces.flat().map((v) => v && v.zona < 0 ? void 0 : v);
    if (planos.some((v) => v === void 0)) err.push("Completá todos los lados.");
    const usados = /* @__PURE__ */ new Map();
    planos.forEach((v) => {
      if (v) usados.set(`${v.zona}:${v.pos}`, (usados.get(`${v.zona}:${v.pos}`) ?? 0) + 1);
    });
    const faltan = cl.filter((c) => !usados.has(c.key));
    if (faltan.length) err.push(`Falta ubicar: ${faltan.map((c) => c.label).join(", ")}.`);
    if ([...usados.values()].some((n) => n > 1)) err.push("Hay clasificados repetidos.");
    const libres = planos.filter((v) => v === null).length;
    if (!planos.some((v) => v === void 0) && libres !== b - cl.length) err.push(`Tiene que haber exactamente ${b - cl.length} lado(s) libre(s).`);
    if (cruces.some(([a, c]) => a === null && c === null)) err.push("Un partido no puede tener los dos lados libres.");
    return err;
  }
  function rondasPlayoff(cuadro) {
    const b = cuadro.length * 2;
    const rondas = [];
    let tam = b;
    let r = 1;
    let previa = [];
    while (tam >= 2) {
      const fase = nombreFase(tam);
      const lista = [];
      for (let j = 1; j <= tam / 2; j++) {
        const titulo = tam === 2 ? fase : `${fase} ${j}`;
        let a, bb, bye = false;
        if (r === 1) {
          const [sa, sb] = cuadro[j - 1];
          a = sa ? etiquetaSlot(sa) : "Libre";
          bb = sb ? etiquetaSlot(sb) : "Libre";
          bye = !sa || !sb;
        } else {
          const lado = (f) => f.bye ? f.a === "Libre" ? f.b : f.a : `Ganador ${f.titulo}`;
          a = lado(previa[2 * j - 2]);
          bb = lado(previa[2 * j - 1]);
        }
        lista.push({ key: `${r}-${j}`, ronda: r, orden: j, fase, titulo, a, b: bb, bye });
      }
      rondas.push(lista);
      previa = lista;
      tam /= 2;
      r++;
    }
    return rondas;
  }
  var DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  var aFecha = (f) => /* @__PURE__ */ new Date(`${f}T12:00:00`);
  var diaCorto = (f) => {
    const d = aFecha(f);
    return `${DIAS[d.getDay()]} ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  };
  var rangoFechas = (ini, fin) => !ini ? "" : !fin || fin === ini ? diaCorto(ini) : `${diaCorto(ini)} al ${diaCorto(fin)}`;
  function textoHorario(h, corto = false) {
    if (!h || !h.fecha && !h.hora) return corto ? "A confirmar" : "Día y horario a confirmar";
    const partes = [];
    if (h.fecha) partes.push(diaCorto(h.fecha));
    if (h.hora) partes.push(corto ? h.hora : `${h.hora} hs`);
    return partes.join(" · ");
  }

  // resultados.ts
  var esAmericano = (f) => f === "americano_7" || f === "americano_9";
  var gamesAmericano = (f) => f === "americano_7" ? 7 : 9;
  var entero = (n) => Number.isInteger(n) && n >= 0 && n <= 99;
  var setNormal = (x, y) => {
    const w = Math.max(x, y), l = Math.min(x, y);
    return w === 6 && l <= 4 || w === 7 && (l === 5 || l === 6);
  };
  var SUPER_TB = 11;
  var superTb = (x, y) => {
    const w = Math.max(x, y), l = Math.min(x, y);
    return w === SUPER_TB ? l <= SUPER_TB - 2 : w > SUPER_TB && w - l === 2;
  };
  var sinResultado = { ok: false, setsA: 0, setsB: 0, gamesA: 0, gamesB: 0 };
  function evaluar(f, r) {
    if (r.wo) {
      const g = esAmericano(f) ? gamesAmericano(f) : 12;
      const s = esAmericano(f) ? 1 : 2;
      return r.wo === "a" ? { ok: true, ganador: "a", setsA: s, setsB: 0, gamesA: g, gamesB: 0 } : { ok: true, ganador: "b", setsA: 0, setsB: s, gamesA: 0, gamesB: g };
    }
    const sets = r.sets ?? [];
    if (!sets.length) return { ...sinResultado, error: "Cargá el resultado." };
    if (sets.some(([x, y]) => !entero(x) || !entero(y))) return { ...sinResultado, error: "Los games tienen que ser números enteros." };
    if (esAmericano(f)) {
      const n = gamesAmericano(f);
      if (sets.length !== 1) return { ...sinResultado, error: "El americano se juega a un solo set." };
      const [x, y] = sets[0];
      if (Math.max(x, y) !== n || Math.min(x, y) > n - 1) return { ...sinResultado, error: `A ${n} games: el ganador llega a ${n} (por ejemplo ${n}-${n - 3} o ${n}-${n - 1}).` };
      return { ok: true, ganador: x > y ? "a" : "b", setsA: x > y ? 1 : 0, setsB: x > y ? 0 : 1, gamesA: x, gamesB: y };
    }
    if (sets.length < 2) return { ...sinResultado, error: "Faltan sets." };
    if (sets.length > 3) return { ...sinResultado, error: "Son 3 sets como máximo." };
    let sa = 0, sb = 0, ga = 0, gb = 0;
    for (let i = 0; i < sets.length; i++) {
      const [x, y] = sets[i];
      if (sa === 2 || sb === 2) return { ...sinResultado, error: "El partido ya estaba definido en 2 sets: sobra el 3ro." };
      const stb = i === 2 && f === "mejor_de_3_stb";
      if (stb ? !superTb(x, y) : !setNormal(x, y)) {
        return { ...sinResultado, error: stb ? `Super tiebreak inválido (${x}-${y}): es a ${SUPER_TB}, con 2 de diferencia (ej. ${SUPER_TB}-${SUPER_TB - 3} o ${SUPER_TB + 2}-${SUPER_TB}).` : `Set ${i + 1} inválido (${x}-${y}).` };
      }
      if (x > y) sa++;
      else sb++;
      if (stb) {
        if (x > y) ga++;
        else gb++;
      } else {
        ga += x;
        gb += y;
      }
    }
    if (sa < 2 && sb < 2) return { ...sinResultado, error: "1 set cada uno: falta el 3ro." };
    return { ok: true, ganador: sa > sb ? "a" : "b", setsA: sa, setsB: sb, gamesA: ga, gamesB: gb };
  }
  function armar(base, resultado, nombre) {
    const { labelA, labelB, ...p } = base;
    const etiquetaA = p.a ? nombre(p.a) : labelA;
    const etiquetaB = p.b ? nombre(p.b) : labelB;
    const comun = { ...p, etiquetaA, etiquetaB, resultado };
    if (p.bye) {
      const pasa = p.a ?? p.b;
      return { ...comun, estado: "libre", ganador: pasa, perdedor: null };
    }
    if (!p.a || !p.b) return { ...comun, estado: resultado ? "desactualizado" : "esperando", ganador: null, perdedor: null };
    if (!resultado) return { ...comun, estado: "pendiente", ganador: null, perdedor: null };
    if (resultado.a !== p.a || resultado.b !== p.b) return { ...comun, estado: "desactualizado", ganador: null, perdedor: null };
    const ev = evaluar(p.formato, resultado);
    if (!ev.ok) return { ...comun, eval: ev, estado: "invalido", ganador: null, perdedor: null };
    const g = ev.ganador === "a" ? p.a : p.b;
    return { ...comun, eval: ev, estado: "jugado", ganador: g, perdedor: g === p.a ? p.b : p.a };
  }
  function estadisticas(ids, partidos) {
    const m = new Map(ids.map((id) => [id, { id, pj: 0, pg: 0, pp: 0, sf: 0, sc: 0, gf: 0, gc: 0 }]));
    for (const p of partidos) {
      if (p.estado !== "jugado" || !p.eval || !p.a || !p.b) continue;
      const fa = m.get(p.a), fb = m.get(p.b);
      if (!fa || !fb) continue;
      const e = p.eval;
      fa.pj++;
      fb.pj++;
      if (e.ganador === "a") {
        fa.pg++;
        fb.pp++;
      } else {
        fb.pg++;
        fa.pp++;
      }
      fa.sf += e.setsA;
      fa.sc += e.setsB;
      fa.gf += e.gamesA;
      fa.gc += e.gamesB;
      fb.sf += e.setsB;
      fb.sc += e.setsA;
      fb.gf += e.gamesB;
      fb.gc += e.gamesA;
    }
    return m;
  }
  function ordenarTodosContraTodos(zona, partidos, filas, manual) {
    const ganoEntre = (x, y) => partidos.find((p) => p.estado === "jugado" && [p.a, p.b].includes(x) && [p.a, p.b].includes(y))?.ganador;
    const clave = (f) => [f.sf - f.sc, f.gf - f.gc, f.gf];
    const cmpClave = (x, y) => {
      const a = clave(x), b = clave(y);
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return b[i] - a[i];
      return 0;
    };
    const lista = zona.map((id) => filas.get(id));
    const orden = [];
    const empatados = [];
    let desempateManual = false;
    const porPg = [...new Set(lista.map((f) => f.pg))].sort((a, b) => b - a);
    for (const pg of porPg) {
      let grupo = lista.filter((f) => f.pg === pg);
      if (grupo.length === 2) {
        const g = ganoEntre(grupo[0].id, grupo[1].id);
        if (g === grupo[1].id) grupo = [grupo[1], grupo[0]];
      } else if (grupo.length > 2) {
        grupo = [...grupo].sort(cmpClave);
        const res = [];
        let i = 0;
        while (i < grupo.length) {
          let j = i + 1;
          while (j < grupo.length && cmpClave(grupo[i], grupo[j]) === 0) j++;
          const sub = grupo.slice(i, j);
          if (sub.length === 2) {
            const g = ganoEntre(sub[0].id, sub[1].id);
            res.push(...g === sub[1].id ? [sub[1], sub[0]] : sub);
          } else if (sub.length > 2) {
            const ids = sub.map((f) => f.id);
            if (manual && ids.every((id) => manual.includes(id))) {
              res.push(...[...sub].sort((x, y) => manual.indexOf(x.id) - manual.indexOf(y.id)));
              desempateManual = true;
            } else {
              res.push(...sub);
              empatados.push(...ids);
            }
          } else res.push(...sub);
          i = j;
        }
        grupo = res;
      }
      orden.push(...grupo);
    }
    return { orden, empatados, desempateManual };
  }
  function resolverZona(cat, zi, nombre) {
    const zona = cat.zonas[zi] ?? [];
    const formato = cat.formatos.zonas;
    const res = (k) => cat.resultadosZona[k];
    const plantilla = partidosDeZona(zona, zi, () => "");
    const base = (n, a, b, labelA, labelB) => {
      const t = plantilla.find((x) => x.numero === n);
      return { key: t.key, tipo: "zona", instancia: "zonas", formato, titulo: `Zona ${LETRAS[zi]} · ${t.codigo}`, a, b, labelA, labelB, bye: false };
    };
    const partidos = [];
    if (zona.length === 3) {
      const pares = [[0, 1], [0, 2], [1, 2]];
      pares.forEach(([x, y], k) => partidos.push(armar(base(k + 1, zona[x], zona[y], "", ""), res(`${zi}-${k + 1}`), nombre)));
    } else if (zona.length === 4) {
      const p1 = armar(base(1, zona[0], zona[3], "", ""), res(`${zi}-1`), nombre);
      const p2 = armar(base(2, zona[1], zona[2], "", ""), res(`${zi}-2`), nombre);
      const p3 = armar(base(3, p1.ganador, p2.ganador, "Ganador P1", "Ganador P2"), res(`${zi}-3`), nombre);
      const p4 = armar(base(4, p1.perdedor, p2.perdedor, "Perdedor P1", "Perdedor P2"), res(`${zi}-4`), nombre);
      partidos.push(p1, p2, p3, p4);
    }
    const filas = estadisticas(zona, partidos);
    const completa = partidos.length > 0 && partidos.every((p) => p.estado === "jugado");
    let tabla;
    if (zona.length === 4) {
      const [, , p3, p4] = partidos;
      const posiciones = [p3.ganador, p3.perdedor, p4.ganador, p4.perdedor];
      const conocidas = posiciones.filter((x) => !!x);
      const resto = zona.filter((id) => !conocidas.includes(id)).map((id) => filas.get(id)).sort((x, y) => y.pg - x.pg || y.sf - y.sc - (x.sf - x.sc) || y.gf - y.gc - (x.gf - x.gc));
      const filasOrd = [0, 1, 2, 3].map((i) => posiciones[i] ? filas.get(posiciones[i]) : null);
      let k = 0;
      tabla = { filas: filasOrd.map((f) => f ?? resto[k++]), posiciones, completa, empatados: [], desempateManual: false };
    } else {
      const { orden, empatados, desempateManual } = ordenarTodosContraTodos(zona, partidos, filas, cat.desempates[String(zi)]);
      const definido = completa && empatados.length === 0;
      tabla = { filas: orden, posiciones: orden.map((f) => definido ? f.id : null), completa, empatados: completa ? empatados : [], desempateManual };
    }
    return { zona: zi, partidos, tabla };
  }
  function resolverTorneo(cat) {
    const nombres = new Map(cat.parejas.map((p) => [p.id, p.nombre]));
    const nombre = (id) => nombres.get(id) ?? "—";
    const zonas = cat.zonas.map((_, zi) => resolverZona(cat, zi, nombre));
    if (!cat.cuadro || erroresCuadro(cat.cuadro, cat.zonas).length) return { zonas, playoff: null, campeon: null };
    const n1 = cat.cuadro.length;
    const estructura = rondasPlayoff(cat.cuadro);
    const playoff = [];
    estructura.forEach((ronda, ri) => {
      const instancia = instanciaDeRonda(n1, ri + 1);
      const formato = cat.formatos[instancia];
      const lista = ronda.map((p) => {
        let a, b;
        if (ri === 0) {
          const [sa, sb] = cat.cuadro[p.orden - 1];
          a = sa ? zonas[sa.zona]?.tabla.posiciones[sa.pos - 1] ?? null : null;
          b = sb ? zonas[sb.zona]?.tabla.posiciones[sb.pos - 1] ?? null : null;
          const labelA = sa ? etiquetaSlot(sa) : "Libre", labelB = sb ? etiquetaSlot(sb) : "Libre";
          return armar({ key: p.key, tipo: "playoff", instancia, formato, titulo: p.titulo, a, b, labelA, labelB, bye: p.bye }, cat.resultadosPlayoff[p.key], nombre);
        }
        const previa = playoff[ri - 1];
        a = previa[2 * p.orden - 2].ganador;
        b = previa[2 * p.orden - 1].ganador;
        return armar({ key: p.key, tipo: "playoff", instancia, formato, titulo: p.titulo, a, b, labelA: p.a, labelB: p.b, bye: false }, cat.resultadosPlayoff[p.key], nombre);
      });
      playoff.push(lista);
    });
    const final = playoff[playoff.length - 1]?.[0];
    return { zonas, playoff, campeon: final?.estado === "jugado" ? final.ganador : null };
  }
  function instanciasDelTorneo(cat) {
    const tam = cat.cuadro?.length ? cat.cuadro.length * 2 : cat.zonas.length ? tamCuadro(clasificados(cat.zonas).length) : 0;
    if (!tam) return INSTANCIAS.map((i) => i.id);
    const out = ["zonas"];
    for (let t = tam; t >= 2; t /= 2) out.push(instanciaDeTam(t));
    return out;
  }
  function textoFormatos(cat, instancias) {
    const nombres = { zonas: "Zonas", "16avos": "16avos", octavos: "Octavos", cuartos: "Cuartos", semifinal: "Semifinal", final: "Final" };
    const grupos = [];
    for (const i of instancias) {
      const f = cat.formatos[i];
      const ult = grupos[grupos.length - 1];
      if (ult && ult.f === f) ult.inst.push(i);
      else grupos.push({ inst: [i], f });
    }
    const desc = {
      mejor_de_3: "al mejor de 3 sets",
      mejor_de_3_stb: `al mejor de 3 sets, el 3ro es super tiebreak a ${SUPER_TB}`,
      americano_7: "americano a 7 games",
      americano_9: "americano a 9 games"
    };
    return grupos.map((g) => {
      const ns = g.inst.map((i) => nombres[i]);
      const lista = ns.length > 1 ? `${ns.slice(0, -1).join(", ")} y ${ns[ns.length - 1]}` : ns[0];
      const d = desc[g.f];
      return `${lista}: ${d}.`;
    }).join(" ");
  }
  function estadoTorneo(cat, campeon) {
    if (cat.cancelado) return "cancelado";
    if (campeon !== void 0 ? campeon : resolverTorneo(cat).campeon) return "finalizado";
    if (Object.keys(cat.resultadosZona).length || Object.keys(cat.resultadosPlayoff).length) return "en_curso";
    return "pendiente";
  }

  // entry.ts
  function desdeFilas(t, ps, is, pts) {
    const parejas = [...ps].sort((a, b) => a.orden - b.orden);
    const maxZona = Math.max(t.cant_zonas, ...parejas.map((p) => (p.zona ?? -1) + 1));
    const zonas = Array.from({ length: maxZona }, (_, zi) => parejas.filter((p) => p.zona === zi).sort((a, b) => (a.posicion ?? 0) - (b.posicion ?? 0)).map((p) => p.id));
    const formatos = { ...FORMATOS_DEFECTO };
    for (const i of is) formatos[i.instancia] = i.formato;
    const c = {
      id: t.id,
      torneo: t.nombre,
      categoria: esCategoriaTorneo(t.categoria) ? t.categoria : CATEGORIA_DEFECTO,
      premio: t.premio ?? "",
      fechaInicio: t.fecha_inicio ?? "",
      fechaFin: t.fecha_fin ?? "",
      inscripcion: t.inscripcion != null ? String(t.inscripcion) : "",
      observacion: t.observacion,
      // en la app se muestran con mayúscula inicial: MASSOT GREGO → Massot Grego
      parejas: parejas.map((p) => {
        const j1 = nombrePropio(p.jugador1), j2 = nombrePropio(p.jugador2);
        return { id: p.id, nombre: `${j1} / ${j2}`, jugador1: j1, jugador2: j2, horario: p.horario, ...p.disponibilidad ? { disponibilidad: p.disponibilidad } : {} };
      }),
      zonas,
      cuadro: t.cuadro,
      desempates: t.desempates ?? {},
      formatos,
      publicado: !!t.publicado,
      soloInfo: !!t.solo_info,
      cancelado: t.estado === "cancelado",
      horariosZona: {},
      horariosPlayoff: {},
      resultadosZona: {},
      resultadosPlayoff: {},
      actualizado: t.actualizado ? Date.parse(t.actualizado) : Date.now()
    };
    for (const p of pts) {
      const k = p.clave.slice(1);
      const zona = p.clave[0] === "Z";
      if (p.fecha || p.hora || p.sede || p.cancha) {
        const h = { fecha: p.fecha ?? "", hora: p.hora ? p.hora.slice(0, 5) : "", ...p.sede ? { sede: p.sede } : {}, ...p.cancha ? { cancha: String(p.cancha) } : {} };
        (zona ? c.horariosZona : c.horariosPlayoff)[k] = h;
      }
      if (p.sets || p.wo) {
        const r = { a: p.pareja_a ?? "", b: p.pareja_b ?? "", sets: p.sets ?? [], ...p.wo ? { wo: p.wo } : {} };
        (zona ? c.resultadosZona : c.resultadosPlayoff)[k] = r;
      }
    }
    return normalizar(c);
  }
  return __toCommonJS(entry_exports);
})();
