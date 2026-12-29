/**
 * Constantes globales de la app.
 * NOTA: el hash de auth NO es seguridad real (cliente-side, cualquiera puede
 * hacer fuerza bruta). Sirve como cortina para casuales/bots.
 */

const AUTH_HASH = 'abb4f04275be6363adddb2edf8852d83f7cfce79795251facdaf660058e8c533';
const AUTH_TTL_MS = 1000 * 60 * 60 * 24 * 7; // sesión válida 7 días

// localStorage keys
const LS_AUTH       = 'circuitopm_auth_v1';
const LS_TOKEN      = 'circuitopm_token';
const LS_CACHE      = 'circuitopm_team_cache';
const LS_CACHE_DATE = 'circuitopm_cache_date';
const LS_BASE       = 'circuitopm_base_url';
const LS_TID        = 'circuitopm_tournament_id';

/**
 * Orden jerárquico de instancias (mejor → peor).
 * Se compara case-insensitive y con startsWith en maxInstance() para tolerar
 * variantes ("Zona A", "Zona 3", etc.).
 */
const INSTANCE_ORDER = ['Campeón', 'Subcampeón', 'Semifinal', 'Cuartos de Final', 'Octavos de Final', 'Zona'];

/**
 * Vista NODO: RPC público de Supabase (mismo que usa nodotorneos.vercel.app).
 * La apikey es "publishable" — viaja embebida en el JS de la propia web
 * pública de NODO, cualquier visitante la usa al cargar la página.
 */
const NODO_SUPABASE_RPC_URL = 'https://vqcaixptpffgxaqwzmqk.supabase.co/rest/v1/rpc/torneos_nodo_publico';
const NODO_SUPABASE_LISTA_RPC_URL = 'https://vqcaixptpffgxaqwzmqk.supabase.co/rest/v1/rpc/torneos_nodo_publicos';
const NODO_SUPABASE_ANON_KEY = 'sb_publishable_iczsp3k9FM-08ZmErsq1qw_B_nNPvC4';

/**
 * Orden jerárquico de instancias de NODO (mejor → peor), tal como vienen en
 * el campo `duplas` del RPC de listado (torneos_nodo_publicos).
 */
const NODO_INSTANCE_ORDER = ['campeon', 'final', 'semifinal', 'cuartos', 'octavos', 'zonas'];
const NODO_INSTANCE_LABELS = {
  campeon: 'Campeón', final: 'Final', semifinal: 'Semifinal', cuartos: 'Cuartos de Final',
  octavos: 'Octavos de Final', zonas: 'Zonas',
};

const NODO_MESES = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
const NODO_DIAS_SEMANA = ['LUN','MAR','MIÉ','JUE','VIE','SÁB','DOM'];
