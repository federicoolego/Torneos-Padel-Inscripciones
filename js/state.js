/**
 * Estado global compartido por todos los archivos.
 * Se declara UNA sola vez acá; el resto de los .js sólo lee/escribe.
 */

// ---- Navegación de nivel app (pantalla principal) ----
let currentAppView = 'nodo';    // 'nodo' | 'circuitopm' — NODO es la pestaña por default
let circuitoPmLoaded = false;   // true tras el primer fetch a circuitopm.ar (lazy load)

// ---- Vista NODO: calendario ----
let nodoTorneos = null;              // cache de torneos_nodo_publicos(), [{id, nombre, categoria, fecha_inicio, fecha_fin, estado, campeon, parejas, jugadores, duplas, ...}]
let nodoCalendarLoaded = false;      // true tras el primer fetch del listado (lazy load)
let nodoCalMonth = new Date();       // mes que se está mostrando en el calendario (día 1 de ese mes)
let nodoCategoriaFiltro = '';        // '' | 'Damas' | 'Caballeros' | 'Mixto'
let nodoCalModo = (() => {           // 'calendario' | 'lista' (se recuerda entre visitas)
  try { return localStorage.getItem('nodoCalModo') === 'lista' ? 'lista' : 'calendario'; }
  catch { return 'calendario'; }
})();
let nodoSelectedId = null;           // id del torneo seleccionado actualmente (resaltado + detalle abajo)

// ---- Vista TORNEO ----
let raw = null;                      // JSON crudo del torneo cargado
let cats = [];                       // raw.data.categories, ordenadas por rank
let sortKey = 'rank';                // columna activa de ordenamiento
let sortDir = 1;                     // 1 asc, -1 desc

// ---- Cache de equipos (persistente en localStorage) ----
let teamCache = {};                  // { [teamId]: { id, dni1, dni2, p1, p2 } }

// ---- Preload modal ----
let preloadCancelled = false;

// ---- Navegación ----
let currentView = 'tournament';      // 'tournament' | 'ranking'

// ---- Vista RANKING (independiente del torneo) ----
let categoriesList = null;           // cache de GET /api/categories, [{id, name, gender, rank, ...}, ...]
let rankingCache = {};               // { [categoryId]: { data, fetchedAt } }
let currentRankingCategoryId = null; // categoryId seleccionado actualmente
let rankingExpanded = new Set();     // DNIs con acordeón abierto
