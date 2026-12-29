/* Reglas puras de «Cripto Cuadra» (sin pantalla ni red). Ciclo corto que se repite hasta que el reloj llega a cero:
     acierto → minas cripto y abres UNA de tres salidas ocultas · error → no minas y ves la correcta.
   Una de las salidas es HACKEAR: eliges a un rival y descifras su contraseña entre tres. Las contraseñas son conceptos de
   economía y la pista es su significado: quien sabe, acierta. La cripto solo ordena la sala: la nota sale de los aciertos. */
export const CLAVES = {   /* agregar siempre al final: por la red viaja la posición */
  escasez: 'No hay recursos suficientes para todo lo que se desea.', costo_oportunidad: 'La mejor alternativa que dejas de lado cuando eliges otra cosa.', trueque: 'Se cambia un producto por otro, sin dinero.',
  demanda: 'Cuánto quieren y pueden comprar las personas a cada precio.', oferta: 'Cuánto quieren y pueden vender los productores a cada precio.', equilibrio: 'A ese precio, lo que se quiere comprar es igual a lo que se quiere vender.',
  inflacion: 'Los precios suben de forma general y sostenida.', deflacion: 'Los precios bajan de forma general y sostenida.', desempleo: 'Hay personas que buscan trabajo y no lo encuentran.',
  monopolio: 'Un solo vendedor domina todo el mercado.', oligopolio: 'Pocas empresas grandes dominan el mercado.', subsidio: 'El Estado da dinero para abaratar un producto.',
  arancel: 'Impuesto que se cobra a los productos que llegan del exterior.', exportacion: 'Se vende a otro país lo producido aquí.', importacion: 'Se compra a otro país lo que se usará aquí.',
  pib: 'Valor de todos los bienes y servicios finales producidos en un país en un período.', recesion: 'La producción del país cae al menos dos trimestres seguidos.', externalidad: 'Una actividad afecta a terceros que no participan en ella.'
};
export const IDS = Object.keys(CLAVES);
/* Como se lee en pantalla: los id no llevan tildes */
const LETRA = { costo_oportunidad: 'costo de oportunidad', inflacion: 'inflación', deflacion: 'deflación', exportacion: 'exportación', importacion: 'importación', pib: 'PIB', recesion: 'recesión' };
export const escrita = id => LETRA[id] || id;
export const baraja = (l, azar) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/* Cinco contraseñas para escoger, distintas para cada jugador */
export const paraElegir = (azar, menos = '') => baraja(IDS.filter(x => x !== menos), azar).slice(0, 5);
export const EVENTOS = {
  impuesto: { ico: '%', nombre: 'IMPUESTO', corto: '−25 %', texto: 'Una cuarta parte de lo que minas va al Estado.' },
  subsidio: { ico: '+', nombre: 'SUBSIDIO', corto: 'equipo ×2', texto: 'Las mejoras de equipo valen el doble.' },
  recesion: { ico: '↓', nombre: 'CAÍDA DEL MERCADO', corto: '−30 %', texto: 'Cada acierto deja 30 % menos.' },
  moda: { ico: '↑', nombre: 'AUGE', corto: '+40 %', texto: 'Cada acierto deja 40 % más.' }
};
export const PARTE = 0.25, CALMA = 60000, NIVEL = 1.35, TOPE_LOCAL = 14;
export const CAJAS = {
  cliente: { nombre: 'Bloque minado' }, pedido: { nombre: 'Bloque gigante' }, local: { nombre: 'Mejor equipo' }, media: { nombre: '+50 % de cripto' }, doble: { nombre: 'Cripto ×2' },
  competir: { nombre: 'HACKEAR' }, seguro: { nombre: 'Cortafuegos' }, cambiar: { nombre: 'Nueva contraseña' }, nada: { nombre: 'Sin señal' }
};
const D = n => Math.round(n);
export const nueva = est => ({ est, dinero: 0, local: 0, seguro: 0, calma: 0, aciertos: 0, racha: 0, sabe: {}, abiertas: {}, intentos: 0, logrados: 0, ganado: 0, perdido: 0, golpes: 0, expuesto: false });
export function factor(op = {}) { return (op.impuesto === 'si' ? 0.75 : 1) * (op.moda === 'si' ? 1.4 : 1) * (op.recesion === 'si' ? 0.7 : 1); }
export const venta = (n, op) => D(20 * Math.pow(NIVEL, n.local) * factor(op));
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
  if (id === 'cliente') return { suma: da(D(v * 1.5)), texto: 'Tu equipo resolvió un bloque.' };
  if (id === 'pedido') return { suma: da(v * 4), texto: '¡Encontraste un bloque enorme!' };
  if (id === 'media') return { suma: da(D(n.dinero / 2)), texto: 'Tu cripto crece 50 %.' };
  if (id === 'doble') return { suma: da(n.dinero), texto: 'Tu cripto se duplica.' };
  if (id === 'local') { n.local = Math.min(TOPE_LOCAL, n.local + (op && op.subsidio === 'si' ? 2 : 1)); return { suma: 0, texto: 'Inversión en capital: ahora minas ' + plata(venta(n, op)) + ' por acierto.' }; }
  if (id === 'seguro') { n.seguro = 1; return { suma: 0, texto: 'El próximo hackeo te quita solo la mitad.' }; }
  return { suma: 0, texto: id === 'nada' ? 'Esta vez no llegó nada.' : '' };
}
export function cambiar(n, est) { n.est = est; n.expuesto = false; }

/* Tres contraseñas (una es la real) y su significado como pista */
export function acertijo(rival, azar) { return { opciones: baraja([rival.est, ...baraja(IDS.filter(x => x !== rival.est), azar).slice(0, 2)], azar), pista: CLAVES[rival.est] }; }
export const botin = r => D(r.dinero * PARTE * (r.seguro ? 0.5 : 1));
export function competir(n, rival, apuesta) {
  n.intentos++; if (apuesta !== rival.est) return { ok: false, gana: 0 };
  const g = botin(rival); n.logrados++; n.dinero += g; n.ganado += g; n.sabe[rival.id] = apuesta; return { ok: true, gana: g };
}
/* Quien recibe el golpe. `ya` en ms: después hay un minuto de calma, que los demás ven: nadie puede hackearlo en ese rato. Nunca se pierde más de la parte que toca */
export function sufrir(n, cuanto, ya) {
  if (n.calma > ya) return 0; const k = Math.max(0, Math.min(D(cuanto), D(n.dinero * PARTE) + 1, n.dinero)); if (!k) return 0;
  n.dinero -= k; n.perdido += k; n.golpes++; n.seguro = 0; n.expuesto = true; n.calma = ya + CALMA; return k;
}

/* Bots del juego: completan la red cuando hay menos de tres rivales. Avanzan al ritmo del estudiante */
export const VECINOS = [['Bot Cacao', 'chip'], ['Bot Rosa', 'bit'], ['Bot Banano', 'cable']];
export const vecino = (i, azar) => Object.assign(nueva(IDS[Math.floor(azar() * IDS.length)]), { id: 'v' + i, nombre: VECINOS[i][0], tipo: VECINOS[i][1], npc: true });
export function turnoVecino(v, azar, op) { if (azar() > 0.65) return; vender(v, true, op); const c = cajas(v, azar)[0]; if (c !== 'competir' && c !== 'cambiar') abrir(v, c, op); }

/* Por la red, junto a la posición, viaja un solo número: la contraseña corrida según la sala y el jugador (así no se lee a simple vista
   en las herramientas del navegador), +100 con cortafuegos y +200 en calma. 0 = todavía sin contraseña */
const VUELTA = 90, corrida = sello => Math.floor(azarDe(sello)() * VUELTA);
export const sellar = (n, sello, ya = 0) => n ? 1 + (IDS.indexOf(n.est) + corrida(sello)) % VUELTA + (n.seguro ? 100 : 0) + (n.calma > ya ? 200 : 0) : 0;
export function abrirSello(dy, sello) { if (!(dy > 0)) return null; const est = IDS[((dy % 100) - 1 - corrida(sello) + VUELTA) % VUELTA]; return est ? { est, seguro: Math.floor(dy / 100) % 2, calma: dy >= 200 } : null; }

export function azarDe(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/* ₿ 1.234 · ₿ 1,23 M */
export const plata = n => { n = D(n); if (n < 1e6) return '₿ ' + String(n).replace(/\B(?=(\d{3})+$)/g, '.'); const [d, u] = n < 1e9 ? [1e6, ' M'] : [1e9, ' mil M']; return '₿ ' + (n / d).toFixed(n / d < 100 ? 2 : 0).replace('.', ',') + u; };

export function resumen(n) {
  const t = ['Terminaste con ' + plata(n.dinero) + '. Tu contraseña era «' + escrita(n.est) + '»: ' + CLAVES[n.est].charAt(0).toLowerCase() + CLAVES[n.est].slice(1)];
  if (n.abiertas.local) t.push('Mejoraste tu equipo ' + n.abiertas.local + (n.abiertas.local === 1 ? ' vez' : ' veces') + '. Por eso cada acierto te dejaba más al final que al inicio.');
  if (n.intentos) t.push('Hackeaste ' + n.intentos + (n.intentos === 1 ? ' vez' : ' veces') + ', descifraste la contraseña ' + n.logrados + ' y ganaste ' + plata(n.ganado) + '.');
  if (n.perdido) t.push('Tus rivales te quitaron ' + plata(n.perdido) + '.');
  const idea = n.intentos - n.logrados >= 2 ? 'Cada contraseña era un concepto de economía y la pista, su significado. Repasa los que no reconociste.' : (n.abiertas.local || 0) >= 3 ? 'Invertir en equipo no da cripto en ese momento, pero aumenta lo que produces después. Eso es capital.' : n.golpes >= 2 ? 'Lo que ganas depende también de lo que hacen tus rivales. Eso se llama interdependencia.' : 'Al abrir una salida dejaste pasar las otras dos. La mejor de ellas fue tu costo de oportunidad.';
  return { textos: t, idea };
}
