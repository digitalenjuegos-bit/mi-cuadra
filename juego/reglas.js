/* Reglas puras de «Mi Cuadra» (sin pantalla ni red). Ciclo corto que se repite hasta que el reloj llega a cero:
     acierto → vendes y abres UNA de tres cajas cerradas · error → no vendes y ves la correcta.
   Una de las cajas es COMPETIR: eliges a un rival y deduces su estrategia secreta entre tres. Si aciertas, te llevas parte de su dinero.
   El dinero solo ordena la sala: la nota sale de los aciertos. */
export const ESTRATEGIAS = {
  precio: { nombre: 'Precio bajo', ico: '🏷️', corto: 'Gano poco por venta, pero vendo mucho' },
  mayor: { nombre: 'Compra al por mayor', ico: '📦', corto: 'Compro mucho y cada unidad me cuesta menos' },
  calidad: { nombre: 'Calidad', ico: '⭐', corto: 'Gasto más en hacerlo bien y cobro más' },
  unico: { nombre: 'Producto único', ico: '💡', corto: 'Vendo algo que nadie más tiene' },
  publicidad: { nombre: 'Publicidad', ico: '📣', corto: 'Gasto en anuncios para que me conozcan' }
};
export const IDS = Object.keys(ESTRATEGIAS);
/* Cada pista le calza a dos estrategias: pensar sube la probabilidad de una en tres a una en dos, o más */
export const PISTAS = [['Vende barato y en grandes cantidades.', 'precio', 'mayor'], ['Cobra caro y aun así le compran.', 'calidad', 'unico'], ['Todo el barrio habla de su negocio.', 'publicidad', 'unico'], ['Sus costos subieron, pero vende más.', 'publicidad', 'calidad'], ['Gana poco por cada unidad y no le preocupa.', 'precio', 'mayor']];
export const EVENTOS = {
  impuesto: { ico: '🧾', nombre: 'IMPUESTO A LAS VENTAS', texto: 'Una cuarta parte de cada venta va al Estado.' },
  subsidio: { ico: '🤝', nombre: 'SUBSIDIO A LA INVERSIÓN', texto: 'Las mejoras del local valen el doble.' },
  recesion: { ico: '📉', nombre: 'RECESIÓN', texto: 'La gente gasta menos. Quien vende barato cae menos.' },
  moda: { ico: '🔥', nombre: 'BOOM DE DEMANDA', texto: 'Las ventas suben 40 %.' }
};
export const PARTE = 0.25, CALMA = 30000, NIVEL = 1.35, TOPE_LOCAL = 14;
export const CAJAS = {
  cliente: { ico: '🙂', nombre: 'Cliente nuevo' }, pedido: { ico: '📋', nombre: 'Pedido grande' }, local: { ico: '🏗️', nombre: 'Mejoras tu local' },
  media: { ico: '📈', nombre: 'Buena semana' }, doble: { ico: '🚀', nombre: 'Semana récord' }, competir: { ico: '⚔️', nombre: '¡A competir!' },
  seguro: { ico: '💚', nombre: 'Clientes fieles' }, cambiar: { ico: '🔄', nombre: 'Nueva estrategia' }, nada: { ico: '🌧️', nombre: 'Día flojo' }
};
const D = n => Math.round(n);
export const nueva = est => ({ est, dinero: 0, local: 0, seguro: 0, calma: 0, aciertos: 0, racha: 0, sabe: {}, abiertas: {}, intentos: 0, logrados: 0, ganado: 0, perdido: 0, golpes: 0, expuesto: false });
export function factor(est, op = {}) { let f = 1; if (op.impuesto === 'si') f *= 0.75; if (op.moda === 'si') f *= 1.4; if (op.recesion === 'si') f *= est === 'precio' || est === 'mayor' ? 0.85 : 0.65; return f; }
export const venta = (n, op) => D(20 * Math.pow(NIVEL, n.local) * factor(n.est, op));
/* Un acierto: vende. La racha suma hasta 50 % más: responder bien varias veces seguidas pesa más que la suerte */
export function vender(n, bien, op) { n.racha = bien ? n.racha + 1 : 0; if (!bien) return 0; n.aciertos++; const v = D(venta(n, op) * (1 + Math.min(5, n.racha - 1) * 0.1)); n.dinero += v; return v; }

const PESOS = n => ({ cliente: 25, pedido: 15, local: n.local < TOPE_LOCAL ? 17 : 0, media: n.dinero > 0 ? 8 : 0, doble: n.dinero > 0 ? 5 : 0, competir: n.aciertos > 2 ? 22 : 0, seguro: n.seguro ? 0 : 6, cambiar: n.expuesto ? 12 : 0, nada: 7 });
/* Tres cajas distintas, según `azar`. Se guardan con la partida: recargar no las cambia */
export function cajas(n, azar) {
  const p = PESOS(n), l = [];
  while (l.length < 3) { const t = Object.entries(p).filter(([k, w]) => w && !l.includes(k)), s = t.reduce((a, x) => a + x[1], 0); let r = azar() * s; l.push((t.find(x => (r -= x[1]) < 0) || t[0])[0]); }
  return l;
}
/* Aplica una caja que no pide nada más. Devuelve { suma, texto } */
export function abrir(n, id, op) {
  n.abiertas[id] = (n.abiertas[id] || 0) + 1; const v = venta(n, op), da = k => { n.dinero += k; return k; };
  if (id === 'cliente') return { suma: da(D(v * 1.5)), texto: 'Compró hoy y volverá mañana.' };
  if (id === 'pedido') return { suma: da(v * 4), texto: 'Una empresa te compró para todo el equipo.' };
  if (id === 'media') return { suma: da(D(n.dinero / 2)), texto: 'Tu dinero crece 50 %.' };
  if (id === 'doble') return { suma: da(n.dinero), texto: 'Tu dinero se duplica.' };
  if (id === 'local') { n.local = Math.min(TOPE_LOCAL, n.local + (op && op.subsidio === 'si' ? 2 : 1)); return { suma: 0, texto: 'Inversión: ahora vendes $' + venta(n, op) + ' por acierto.' }; }
  if (id === 'seguro') { n.seguro = 1; return { suma: 0, texto: 'El próximo ataque te quita solo la mitad.' }; }
  return { suma: 0, texto: id === 'nada' ? 'Hoy no entró nadie. También pasa.' : '' };
}
export function cambiar(n, est) { n.est = est; n.expuesto = false; }

/* Tres opciones para adivinar (una es la real) y una pista verdadera */
export function acertijo(rival, azar) {
  const otras = IDS.filter(x => x !== rival.est), a = otras.splice(Math.floor(azar() * 4), 1)[0], b = otras[Math.floor(azar() * 3)], l = [rival.est, a, b];
  for (let i = 2; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  const p = PISTAS.filter(x => x.includes(rival.est)); return { opciones: l, pista: p[Math.floor(azar() * p.length)][0] };
}
export const botin = r => D(r.dinero * PARTE * (r.seguro ? 0.5 : 1));
export function competir(n, rival, apuesta) {
  n.intentos++; if (apuesta !== rival.est) return { ok: false, gana: 0 };
  const g = botin(rival); n.logrados++; n.dinero += g; n.ganado += g; n.sabe[rival.id] = apuesta; return { ok: true, gana: g };
}
/* Quien recibe el golpe. `ya` en ms: después hay medio minuto de calma. Nunca se pierde más de la parte que toca */
export function sufrir(n, cuanto, ya) {
  if (n.calma > ya) return 0; const k = Math.max(0, Math.min(D(cuanto), D(n.dinero * PARTE) + 1, n.dinero)); if (!k) return 0;
  n.dinero -= k; n.perdido += k; n.golpes++; n.seguro = 0; n.expuesto = true; n.calma = ya + CALMA; return k;
}

/* Negocios del juego: completan la cuadra cuando hay menos de tres rivales. Avanzan al ritmo del estudiante */
export const VECINOS = [['Don Trigo', 'panaderia'], ['Doña Menta', 'heladeria'], ['La Tuerca', 'taller']];
export const vecino = (i, azar) => Object.assign(nueva(IDS[Math.floor(azar() * 5)]), { id: 'v' + i, nombre: VECINOS[i][0], tipo: VECINOS[i][1], npc: true });
export function turnoVecino(v, azar, op) { if (azar() > 0.65) return; vender(v, true, op); const c = cajas(v, azar)[0]; if (c !== 'competir' && c !== 'cambiar') abrir(v, c, op); }

export function azarDe(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/* $1.234 · $1,23 M */
export const plata = n => { n = D(n); if (n < 1e6) return '$' + String(n).replace(/\B(?=(\d{3})+$)/g, '.'); const [d, u] = n < 1e9 ? [1e6, ' M'] : [1e9, ' mil M']; return '$' + (n / d).toFixed(n / d < 100 ? 2 : 0).replace('.', ',') + u; };

export function resumen(n) {
  const t = ['Terminaste con ' + plata(n.dinero) + ' y la estrategia «' + ESTRATEGIAS[n.est].nombre + '»: ' + ESTRATEGIAS[n.est].corto.toLowerCase() + '.'];
  if (n.abiertas.local) t.push('Invertiste ' + n.abiertas.local + (n.abiertas.local === 1 ? ' vez' : ' veces') + ' en tu local. Por eso cada acierto te dejaba más al final que al inicio.');
  if (n.intentos) t.push('Competiste ' + n.intentos + (n.intentos === 1 ? ' vez' : ' veces') + ', dedujiste la estrategia ' + n.logrados + ' y ganaste ' + plata(n.ganado) + '.');
  if (n.perdido) t.push('Tus rivales te quitaron ' + plata(n.perdido) + '.');
  const idea = n.golpes >= 2 ? 'Lo que ganas depende también de lo que hacen tus rivales. Eso se llama interdependencia y es típico de un oligopolio.' : n.intentos >= 3 ? 'Decidiste con una pista incompleta. En economía eso se llama información imperfecta.' : (n.abiertas.local || 0) >= 3 ? 'Invertir en capital no da dinero ese día, pero aumenta lo que produces después.' : 'Al abrir una caja dejaste pasar las otras dos. La mejor de ellas fue tu costo de oportunidad.';
  return { textos: t, idea };
}
