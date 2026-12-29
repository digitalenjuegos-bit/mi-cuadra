/* ══════════════════════════════════════════════════════════════════════════
   Configuración del juego. Es el ÚNICO archivo de la base que cambia de un
   juego a otro (además del juego en sí).

   Datos en Firebase (rama kart_economia, la única con reglas abiertas):
   · Compartidos por todos los juegos: bancos/, nominas/, nominas_activo,
     docente/claveHash  → un banco Aiken, una nómina y una clave sirven para todos.
   · Propios de cada juego: juegos/<JUEGO.id>/{notas, ajustes, activa, curso_activo}
   ══════════════════════════════════════════════════════════════════════════ */

import { plata } from '../juego/reglas.js';
export const JUEGO = {
  id: 'mi-cuadra',          /* minúsculas y guiones; nunca cambiarlo con notas guardadas */
  titulo: 'Mi Cuadra',
  subtitulo: 'Economía IB',
  rankingMax: 10,
  maxPreguntas: 20,
  palabraJugador: 'comerciante',
  palabraJugadores: 'comerciantes',
  /* Sala en línea: puntos = dinero. En cada posición viajan las preguntas respondidas (lugar) y la estrategia (dy) */
  sala: { soloEnLinea: true, orden: 'puntos', reloj: 'si', adelanto: 7000, unidad: '', rotulo: 'Vas', valor: j => plata(j.puntos), detalle: j => plata(j.puntos),
    regla: 'Elige una estrategia secreta. Cada acierto te deja vender y abrir una de tres cajas. Si te toca competir, deduce la estrategia de un rival y llévate parte de su dinero. Gana quien tenga más dinero cuando el reloj llegue a cero. La nota sale solo de los aciertos.',
    /* El docente cambia el mercado durante la partida (juego/reglas.js, EVENTOS) */
    opciones: [
      { clave: 'impuesto', etiqueta: '🧾 IMPUESTO', ayuda: 'Una cuarta parte de las ventas va al Estado.', regla: 'Hay un impuesto a las ventas.' },
      { clave: 'subsidio', etiqueta: '🤝 SUBSIDIO', ayuda: 'Las mejoras del local valen el doble.', regla: 'Hay un subsidio a la inversión.' },
      { clave: 'recesion', etiqueta: '📉 RECESIÓN', ayuda: 'Las ventas caen; las de precio bajo caen menos.', regla: 'Hay recesión.' },
      { clave: 'moda', etiqueta: '🔥 BOOM', ayuda: 'Las ventas suben 40 %.', regla: 'Hay un boom de demanda.' }],
    tiempos: { campos: [{ clave: 'min', etiqueta: '3 · Duración de la partida', opciones: [5, 7, 10, 12, 15, 20].map(m => [m, m + ' minutos']), defecto: 10 }],
      calcular: (v, a, preguntas) => ({ dura: v.min * 60, final: 0, texto: 'Con ' + preguntas + ' preguntas de evaluación hay unos ' + Math.round(v.min * 60 / preguntas) + ' segundos para cada una, con su caja.' + (v.min * 60 / preguntas < 25 ? ' Es poco: usa menos preguntas o más minutos.' : ' Quien termine antes sigue con preguntas extra, que no cambian la nota.') }) },
    podio: { dir: 'juego/podio/', figuras: ['panaderia', 'heladeria', 'taller', 'jugos', 'libreria', 'floristeria'],
      nombres: { panaderia: 'Panadería', heladeria: 'Heladería', taller: 'Taller de bicis', jugos: 'Juguería', libreria: 'Librería', floristeria: 'Floristería' } } },
  metricas: [
    { clave: 'respuesta', etiqueta: 'Tiempo de respuesta', formato: 'tiempo', orden: 'asc' },   /* solo de los aciertos; nunca toca la nota */
    { clave: 'valor', etiqueta: 'Dinero ($)', formato: 'numero', orden: 'desc' },
    { clave: 'golpes', etiqueta: 'Rivales deducidos', formato: 'numero', orden: 'desc' }
  ],
  ajustesExtra: [
    { clave: 'velocidad', etiqueta: 'Velocidad de respuesta en el ranking (no afecta la nota)', opciones: [['60', 'Cuenta, máximo 60 s por pregunta'], ['90', 'Cuenta, máximo 90 s por pregunta'], ['120', 'Cuenta, máximo 2 min por pregunta'], ['180', 'Cuenta, máximo 3 min por pregunta'], ['no', 'No cuenta']], defecto: '90' }
  ]
};

export const FIREBASE_DB_URL_REAL = 'https://coevaluacionhistoria-default-rtdb.firebaseio.com';
export const FIREBASE_ROOT = 'kart_economia';

/* Huella SHA-256 de la clave por defecto del panel. Si el docente cambió la clave
   (pestaña CLAVE, en cualquier juego), vale la del servidor, que es compartida. */
export const TEACHER_KEY_HASH = '7e1d67c1260f8592ee80e0eac8535a2b2aee7c80a92f9be791b7d4acbda7b699';

/* ?db=<url> solo en localhost, para probar con qa/fake-firebase.py sin tocar datos reales */
const LOCAL = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const FIREBASE_DB_URL = (LOCAL && new URLSearchParams(location.search).get('db')) || FIREBASE_DB_URL_REAL;

/* Prefijo de todo lo que se guarda en el navegador: cada juego del mismo sitio
   (digitalenjuegos-bit.github.io) tiene el suyo y no se mezclan. */
export const LS = 'eco_' + JUEGO.id + '_';
/* La sesión del docente sí se comparte entre juegos y con el kart: misma clave, misma pestaña. */
export const SESSION_KEY = 'kart_docente_sesion';
export const LEVELS = ['1BGU', '2BGU', '3BGU'];
