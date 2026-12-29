/* «Mi Cuadra»: solo en línea. Pantalla del estudiante; las reglas están en reglas.js y la evaluación en base/. */
import { JUEGO, LS } from '../base/config.js';
import { iniciarEvaluacion } from '../base/estudiante.js';
import { entrarSala, salaPara, salidaComun, avisoCerrada } from '../base/sala.js';
import { tarjetaSala } from '../base/sala-hud.js';
import { podioEnJuego } from '../base/podio.js';
import { avisoTiempo } from '../base/candado.js';
import { crearVelocidad } from '../base/velocidad.js';
import * as Store from '../base/store.js';
import * as R from './reglas.js';
import { NEGOCIOS, personaje, figura, local, gente } from './negocios.js';
import { sonar, estaMudo, alternarMudo } from './sonido.js';
import { oirSala, nivelSala } from './musica.js';

const $ = id => document.getElementById(id), dormir = ms => new Promise(f => setTimeout(f, ms));
const el = (tag, cls, t) => { const e = document.createElement(tag); if (cls) e.className = cls; if (t != null) e.textContent = t; return e; };
const E = R.ESTRATEGIAS;

/* ══════════ Portada ══════════ */
let tipo = personaje(localStorage.getItem(LS + 'pj')).id;
$('mcFachada').innerHTML = ['heladeria', 'panaderia', 'jugos', 'libreria'].map((n, i) => local(n, { nivel: [2, 4, 1, 3][i] })).join('');
NEGOCIOS.forEach(n => { const b = el('button', 'mc-neg'); b.type = 'button'; b.dataset.id = n.id; b.innerHTML = '<svg viewBox="-34 -46 68 112">' + figura(n.id) + '</svg>'; b.append(n.nombre); b.addEventListener('click', () => { tipo = n.id; localStorage.setItem(LS + 'pj', tipo); marcar(); sonar.energia(); }); $('mcNegocios').append(b); });
function marcar() { document.querySelectorAll('.mc-neg').forEach(b => { const si = b.dataset.id === tipo; b.classList.toggle('sel', si); b.setAttribute('aria-pressed', si); }); } marcar();
$('mcComo').addEventListener('click', () => { $('mcComoCapa').hidden = false; $('mcComoCerrar').focus(); });
$('mcComoCerrar').addEventListener('click', () => { $('mcComoCapa').hidden = true; });

const sesion = await iniciarEvaluacion({ raiz: $('inicio'), reglasExtra: 'Se juega en línea con tu curso. Si aciertas, vendes y abres una de tres cajas; si fallas, no vendes. Se juega hasta que el reloj llegue a cero.' });
$('mcComoCapa').hidden = true;
const para = { ada: sesion.examen.codigo, curso: sesion.estudiante.curso, prueba: sesion.prueba };
oirSala(para).catch(() => {});

/* ══════════ Solo en línea: sin una sala abierta no se empieza ══════════ */
async function esperarSala() {
  let ov = null, parar = false; sesion.alCerrarse(() => { parar = true; if (ov) ov.remove(); avisoTiempo(sesion.respondidas.length, sesion.preguntas.length); });
  while (!parar) {
    let v = null, red = true; try { v = await Store.getSala(); } catch (e) { red = false; }
    if (parar) break;
    if (salaPara(v, para)) { if (ov) { ov.remove(); ov = null; } const s = await entrarSala({ sesion, personaje: sesion.estadoGuardado ? sesion.estadoGuardado.tipo : tipo }); if (s && !s.solo) return s; }
    if (!ov) { ov = el('div', 'ev-overlay mc-sin-sala'); ov.innerHTML = '<div class="ev-card"><h2>ESPERA A TU DOCENTE</h2><p></p></div>'; document.body.append(ov); }
    ov.querySelector('p').textContent = red ? 'Mi Cuadra se juega en línea, con todo el curso. Entrarás solo apenas tu docente abra la sala. No cierres esta página.' : 'No hay conexión. Seguimos intentando entrar a la sala.';
    await dormir(3000);
  }
  return new Promise(() => {});
}
const sala = await esperarSala();
$('portada').hidden = true; document.body.classList.remove('en-portada'); $('juego').hidden = false;

/* ══════════ Estado ══════════ */
const N = sesion.preguntas.length, respondidas = new Set(sesion.respondidas.map(a => a.pos));
const azar0 = R.azarDe(sala.yoId + sala.id);
const st = Object.assign({ tipo, fase: 'clave', n: null, vecinos: [0, 1, 2].map(i => R.vecino(i, azar0)), cajas: null, turno: 0, extra: null, usadas: [], extras: 0, k: 0, ataques: [], vistos: {} }, sesion.estadoGuardado || {});
if (st.salaId !== sala.id) { st.salaId = sala.id; st.ataques = []; st.vistos = {}; }
const guardar = () => { if (!terminado) sesion.guardarEstado(st); };
let terminado = false, cerrada = false, S = null, salaFin = null, op = {}, enviar = false, botones = [], seguir = null, enCuenta = !!sala.salida, turnoP = 0;
const vel = crearVelocidad({ sesion, st, guardar }), panel = $('mcPanel'), $$ = R.plata, azarT = x => R.azarDe([sala.yoId, st.turno, x].join('·'));
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ══════════ Calle y datos ══════════ */
let pintado = '', previo = {}, avisoT = 0;
function avisar(t, mal, ms = 4200) { const a = $('mcAviso'); a.textContent = t; a.classList.toggle('mal', !!mal); a.hidden = false; clearTimeout(avisoT); avisoT = setTimeout(() => { a.hidden = true; }, ms); }
function volar(t, mal) { const v = $('mcVuela'); v.textContent = t; v.className = 'mc-vuela'; void v.offsetWidth; v.className = 'mc-vuela va' + (mal ? ' mal' : ''); }
/* El dinero sube contando, como una caja registradora */
function dinero(v) {
  const b = $('mcCaja'), a = previo.d ?? v, c = b.parentElement; previo.d = v; clearInterval(previo.h); if (a === v || quieto) { b.textContent = $$(v); return; }
  c.classList.remove('sube', 'baja'); void c.offsetWidth; c.classList.add(v > a ? 'sube' : 'baja'); const t0 = performance.now(); previo.h = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / 600); b.textContent = $$(a + (v - a) * k); if (k === 1) { clearInterval(previo.h); setTimeout(() => c.classList.remove('sube', 'baja'), 500); } }, 40);
}
const nivelDe = n => Math.min(5, Math.ceil(n.local / 2));   /* el dibujo tiene cinco mejoras */
function hud(cara = 'feliz') {
  const n = st.n, nv = n ? nivelDe(n) : 0, f = nv + cara; if (f !== pintado) { const sube = pintado && nv > +pintado[0]; pintado = f; $('mcLocal').innerHTML = local(st.tipo, { nivel: nv, cara }); if (sube) mover('sube'); }
  $('mcPreg').textContent = Math.min(N, respondidas.size + (st.fase === 'pregunta' && respondidas.size < N ? 1 : 0)) + ' / ' + N;
  $('mcSecreto').hidden = !n; if (!n) return; dinero(n.dinero); $('mcVenta').textContent = $$(R.venta(n, op));
  $('mcSecreto').textContent = ''; $('mcSecreto').append(E[n.est].ico + ' ' + E[n.est].nombre + (n.seguro ? ' · 💚' : ''), el('small', null, 'Solo tú la ves'));
  const F = $('mcFila'), chica = innerWidth < 900, q = Math.min(chica ? 10 : 16, 2 + n.local + Math.min(4, n.racha)); while (F.children.length > q) F.lastChild.remove(); while (F.children.length < q) { const i = F.children.length; F.insertAdjacentHTML('beforeend', gente(i)); const g = F.lastChild; g.style.left = (i % 2 ? 100 : -10) + '%'; g.style.animationDelay = -(i * .37 % 1.4) + 's'; requestAnimationFrame(() => { g.style.left = (chica ? (i % 2 ? 76 + (i >> 1) * 4.5 : 12 - (i >> 1) * 4.5) : (i % 2 ? 60 + (i >> 1) * 5 : 35 - (i >> 1) * 5)) + '%'; }); }
}
function mover(c) { const l = $('mcLocal'); l.classList.remove('sube', 'baja'); void l.offsetWidth; l.classList.add(c); }

/* ══════════ Panel ══════════ */
function limpiar(titulo, texto, cls = '') { turnoP++; panel.textContent = ''; panel.className = 'mc-panel ' + cls; botones = []; seguir = null; panel.scrollTop = 0; if (titulo) panel.append(el('h2', null, titulo)); if (texto) panel.append(el('p', null, texto)); return turnoP; }
function opciones(lista, cls = '') {
  const c = el('div', 'mc-ops ' + cls); botones = lista.map((o, i) => { const b = el('button', 'mc-op'); b.type = 'button'; if (o.id) b.dataset.id = o.id; b.append(el('b', null, o.titulo)); if (o.texto) b.append(cls ? el('small', null, o.texto) : el('span', null, o.texto)); if (o.extra) { const s = el('small'); s.append(el('em', null, o.extra)); b.append(s); } b.addEventListener('click', () => { if (!cerrada && !enCuenta && !terminado) o.al(i); }); c.append(b); return b; }); panel.append(c); return c;
}
function continuar(t, f, espera = 0) { const p = el('div', 'mc-pie'), b = el('button', 'ev-btn verde', t); b.type = 'button'; b.disabled = !!espera; b.addEventListener('click', () => { if (!cerrada && !terminado) f(); }); p.append(b); panel.append(p); seguir = b; if (espera) setTimeout(() => { b.disabled = false; }, espera); panel.scrollTop = panel.scrollHeight; }
/* Sigue solo a los ms, o antes si toca la pantalla: el juego no se detiene */
function solo(f, ms) { const t = turnoP; let ya = false; const ir = () => { if (ya || t !== turnoP || cerrada || terminado) return; ya = true; panel.removeEventListener('click', ir); f(); }; seguir = { disabled: false, click: ir }; setTimeout(() => { if (t === turnoP) panel.addEventListener('click', ir); }, 350); setTimeout(ir, ms); }
addEventListener('keydown', e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; const i = '1234567'.indexOf(e.key); if (i >= 0 && botones[i] && !botones[i].disabled) botones[i].click(); else if (e.key === 'Enter' && seguir && !seguir.disabled && e.target !== seguir) { e.preventDefault(); seguir.click(); } });

const siguiente = () => { if (terminado || cerrada) return; st.fase = 'pregunta'; st.cajas = null; st.caso = null; st.turno++; guardar(); preguntar(); };
function mostrar() {
  if (terminado || cerrada) return; if (!st.n) return elegirClave();
  if (st.fase === 'cajas' && st.cajas) return mostrarCajas(); if (st.fase === 'rival') return elegirRival(); if (st.fase === 'cambiar') return elegirClave(true); preguntar();
}
function elegirClave(nueva) {
  hud(); limpiar(nueva ? 'Elige tu nueva estrategia' : 'Elige tu estrategia secreta', nueva ? 'Lo que tus rivales sabían de ti deja de servir.' : 'Nadie más la ve. Quien la deduzca se llevará parte de tu dinero.');
  opciones(R.IDS.filter(id => !nueva || id !== st.n.est).map(id => ({ id, titulo: E[id].ico + ' ' + E[id].nombre, texto: E[id].corto, al: () => { sonar.etapa(); if (nueva) { R.cambiar(st.n, id); return siguiente(); } st.n = R.nueva(id); st.fase = 'pregunta'; guardar(); hud(); preguntar(); } })), 'mc-cinco');
}

/* ══════════ Preguntas: primero las de la evaluación; después, extras del mismo banco que no cambian la nota ══════════ */
function tomar() {
  const p = sesion.preguntas.find(x => !respondidas.has(x.pos)); if (p) return { q: p.q, options: p.options, pos: p.pos };
  let x = sesion.adicional(st.usadas, st.extra); if (!x) { st.usadas = []; x = sesion.adicional([], null); }
  if (x) { st.extra = x.id; return Object.assign(x, { extra: true }); }
  const v = sesion.preguntas[st.extras % N]; return { q: v.q, options: v.options, extra: true, responder: i => ({ ok: i === v.answerIdx, correctaIdx: v.answerIdx, explicacion: v.explanation }) };   /* el banco no tiene más: se repasan las mismas */
}
function preguntar() {
  st.fase = 'pregunta'; const p = tomar(); limpiar(null, null, 'mc-preg'); hud();
  if (!p.extra) panel.append(vel.reloj(p.pos)); panel.append(el('h2', null, p.extra ? 'Pregunta extra: ya no cambia tu nota' : 'Pregunta ' + (respondidas.size + 1) + ' de ' + N), el('p', 'mc-q', p.q));
  opciones(p.options.map((o, i) => ({ titulo: 'ABCD'[i] + '. ', texto: o, al: () => responder(p, i) })), ''); botones.forEach((b, i) => { b.classList.add('c' + i); });
}
function responder(p, i) {
  if (st.fase !== 'pregunta' || botones.some(b => b.disabled)) return; let r;
  if (p.extra) { r = p.responder(i); st.extras++; if (p.id != null) st.usadas.push(p.id); st.extra = null; } else { if (respondidas.has(p.pos)) return; r = vel.contar(() => sesion.responder(p.pos, i)); respondidas.add(p.pos); }
  const v = R.vender(st.n, r.ok, op), a = azarT('c'); st.vecinos.forEach(x => R.turnoVecino(x, a, op));
  if (r.ok) { st.fase = 'cajas'; st.cajas = R.cajas(st.n, a); if (!hayRivales()) st.cajas = st.cajas.map(c => c === 'competir' ? (st.cajas.includes('pedido') ? 'nada' : 'pedido') : c); } else st.turno++; guardar();
  botones.forEach((b, k) => { b.disabled = true; if (k === r.correctaIdx) b.classList.add('ok'); else if (k === i) b.classList.add('bad'); else b.classList.add('otra'); }); botones = [];
  (r.ok ? sonar.acierto : sonar.fallo)(); hud(r.ok ? 'feliz' : 'triste');
  if (r.ok) { volar('+' + $$(v) + (st.n.racha > 1 ? ' 🔥' + st.n.racha : '')); solo(mostrarCajas, 750); return; }
  panel.append(el('p', 'mc-fb bad', 'La correcta es la ' + 'ABCD'[r.correctaIdx] + '. Esta vez no vendiste.')); if (r.explicacion) panel.append(el('p', null, r.explicacion.replace(/\*\*/g, '')));
  continuar('SIGUIENTE ▸', () => { golpeVecino(); siguiente(); }, 2500);
}

/* ══════════ Las tres cajas ══════════ */
function mostrarCajas() {
  hud(); limpiar('¡Correcto! Abre una caja', null, 'mc-oscuro'); const f = el('div', 'mc-cajas');
  botones = st.cajas.map((id, i) => { const b = el('button', 'mc-caja'); b.type = 'button'; b.setAttribute('aria-label', 'Caja ' + (i + 1)); b.innerHTML = '<span class="mc-tapa"></span><b>?</b>'; b.style.setProperty('--i', i); b.addEventListener('click', () => { if (!cerrada && !terminado) abrirCaja(i); }); f.append(b); return b; }); botones.ids = st.cajas.slice();
  panel.append(f, el('p', 'mc-pista', 'Solo puedes abrir una.'));
}
function abrirCaja(i) {
  if (st.fase !== 'cajas') return; const id = st.cajas[i], C = R.CAJAS[id], bs = botones; botones = [];
  const res = id === 'competir' || id === 'cambiar' ? null : R.abrir(st.n, id, op); st.fase = id === 'competir' ? 'rival' : id === 'cambiar' ? 'cambiar' : 'listo'; if (st.fase === 'listo') { st.cajas = null; st.turno++; st.fase = 'pregunta'; } else { st.n.abiertas[id] = (st.n.abiertas[id] || 0) + 1; } guardar();
  bs.forEach((b, k) => { b.disabled = true; const D = R.CAJAS[k === i ? id : bs.ids[k]]; b.classList.add(k === i ? 'abierta' : 'pasada'); b.innerHTML = '<i>' + D.ico + '</i><small>' + D.nombre + '</small>'; });
  const t = panel.querySelector('.mc-pista'); t.className = 'mc-pista grande'; t.textContent = res ? (res.suma ? '+' + $$(res.suma) + ' · ' : '') + res.texto : id === 'competir' ? 'Deduce la estrategia de un rival y llévate parte de su dinero.' : 'Es tu oportunidad de despistar a tus rivales.';
  if (id === 'nada') sonar.sinEnergia(); else if (id === 'doble' || id === 'media' || id === 'local') sonar.hito(); else if (id === 'competir') sonar.alerta(); else sonar.energia();
  if (res && res.suma) volar('+' + $$(res.suma)); panel.querySelector('h2').textContent = C.nombre; hud(id === 'nada' ? 'triste' : 'feliz');
  solo(() => id === 'competir' ? elegirRival() : id === 'cambiar' ? elegirClave(true) : (golpeVecino(), preguntar()), id === 'local' || id === 'seguro' ? 2300 : 1700);
}

/* ══════════ Competir ══════════ */
function rivales() {
  const l = (S ? S.jugadores : []).filter(j => j.id !== sala.yoId && !j.fin && j.activo && j.dy > 0).map(j => ({ id: j.id, nombre: j.nombre, tipo: j.personaje, dinero: j.puntos, est: R.IDS[(j.dy % 10) - 1], seguro: j.dy >= 10 ? 1 : 0 })).filter(r => r.est);
  l.sort((a, b) => b.dinero - a.dinero); const ver = l.slice(0, 2), a = azarT('r'), resto = l.slice(2); while (ver.length < 5 && resto.length) ver.push(resto.splice(Math.floor(a() * resto.length), 1)[0]);   /* los dos primeros y tres al azar */
  return ver.concat(l.length < 3 ? st.vecinos.slice(0, 3 - l.length) : []).filter(r => r.dinero > 0);
}
const hayRivales = () => rivales().length > 0;
function elegirRival() {
  const l = rivales(); if (!l.length) return siguiente(); hud(); limpiar('¿Con quién compites?', null, 'mc-oscuro');
  opciones(l.map(r => ({ id: r.id, titulo: r.nombre + (r.npc ? ' (del juego)' : ''), texto: $$(r.dinero) + (r.seguro ? ' · 💚 clientes fieles' : ''), extra: st.n.sabe[r.id] ? '🔎 Antes usaba ' + E[st.n.sabe[r.id]].nombre.toLowerCase() : '', al: () => adivinar(r.id) })), 'mc-riv');
  botones.forEach((b, i) => { const s = el('span', 'mc-cara'); s.innerHTML = '<svg viewBox="-30 -40 60 62">' + figura(l[i].tipo) + '</svg>'; b.prepend(s); });
}
const rivalDe = id => { const j = (S ? S.jugadores : []).find(x => x.id === id); return j && !j.fin && j.dy > 0 ? { id, nombre: j.nombre, dinero: j.puntos, est: R.IDS[(j.dy % 10) - 1], seguro: j.dy >= 10 ? 1 : 0 } : st.vecinos.find(v => v.id === id); };
async function escribir(e, t) { const v = turnoP; if (quieto) { e.textContent = t; return true; } for (let i = 2; i <= t.length + 1; i += 2) { if (v !== turnoP) return false; e.textContent = t.slice(0, i); await dormir(22); } return v === turnoP; }
async function adivinar(id) {
  const r = rivalDe(id); if (!r) return elegirRival(); sonar.energia();
  const q = R.acertijo(r, azarT('a' + id + r.est)); limpiar(null, null, 'mc-oscuro mc-espia');
  const h = el('h2'), p = el('p', 'mc-pistag'); panel.append(h, p); if (!await escribir(h, 'Investigando a ' + r.nombre.replace(/\.$/, '') + '…')) return; if (!await escribir(p, 'Pista: ' + q.pista)) return;
  panel.append(el('p', null, '¿Cuál es su estrategia secreta?')); opciones(q.opciones.map(x => ({ id: x, titulo: E[x].ico + ' ' + E[x].nombre, texto: E[x].corto, extra: st.n.sabe[r.id] === x ? '🔎 La usaba antes' : '', al: () => apostar(id, x) })), 'mc-tres');
}
async function apostar(id, x) {
  if (st.fase !== 'rival' || botones.some(b => b.disabled)) return; botones.forEach(b => { b.disabled = true; b.classList.add(b.dataset.id === x ? 'elegida' : 'otra'); }); const bs = botones, t = turnoP; botones = [];
  const e = el('p', 'mc-pistag'); panel.append(e); panel.scrollTop = panel.scrollHeight; await escribir(e, 'Comparando precios y clientes…'); await dormir(quieto ? 200 : 500); if (t !== turnoP || cerrada || terminado) return;
  const r = rivalDe(id); if (!r) { e.textContent = 'Ese negocio ya cerró.'; return solo(siguiente, 1200); }
  const f = R.competir(st.n, r, x); st.fase = 'pregunta'; st.cajas = null; st.turno++; if (f.ok) { if (r.npc) R.sufrir(r, f.gana, 0); else atacar(id, f.gana); } else if (st.n.sabe[id] === x) delete st.n.sabe[id]; guardar();
  bs.find(b => b.dataset.id === x).classList.add(f.ok ? 'ok' : 'bad'); e.className = 'mc-fb ' + (f.ok ? 'ok' : 'bad'); e.textContent = f.ok ? '¡La dedujiste! Te llevas ' + $$(f.gana) + ' de ' + r.nombre.replace(/\.$/, '') + '.' : 'No era esa. ' + r.nombre + ' conserva sus clientes.';
  if (f.ok) { sonar.hito(); volar('+' + $$(f.gana)); } else sonar.fallo(); hud(f.ok ? 'feliz' : 'triste'); panel.scrollTop = panel.scrollHeight; solo(preguntar, 2200);
}
/* Los negocios del juego solo compiten cuando completan la cuadra */
function golpeVecino() { const l = rivales().filter(r => r.npc); if (!l.length || st.n.aciertos < 5) return; const a = azarT('g'); if (a() < 0.06) recibir(l[Math.floor(a() * l.length)].nombre, R.botin(st.n)); }

/* ══════════ En línea: ataques, mercado, puesto y reloj ══════════
   Ataques en sala/viva/ev/<yo> = «n~víctima~dinero;…» con los 4 últimos: quien recibe aplica una sola vez cada n */
function atacar(id, cuanto) { st.ataques = st.ataques.concat([[++st.k, id, cuanto].join('~')]).slice(-4); enviar = true; despachar(); }
let enviando = false;
async function despachar() { if (!enviar || enviando) return; enviando = true; const t = st.ataques.join(';'); if (await sala.evento(t)) enviar = t !== st.ataques.join(';'); enviando = false; }
function recibir(quien, cuanto) {
  const k = R.sufrir(st.n, cuanto, Date.now()); if (!k) return; guardar(); sonar.alerta(); mover('baja'); volar('−' + $$(k), true); hud('triste'); document.body.classList.add('mc-golpe'); setTimeout(() => { document.body.classList.remove('mc-golpe'); if (!terminado) hud(); }, 1800);
  avisar('⚔️ ' + quien + ' dedujo tu estrategia y se llevó ' + $$(k) + '.', true, 5000);
}
function leerAtaques(s) {
  if (!st.n || terminado) return;
  Object.entries(s.ev || {}).forEach(([de, txt]) => { if (de === sala.yoId) return; const l = String(txt).split(';').map(x => x.split('~')), van = st.vistos[de] || 0; l.forEach(([n, a, c]) => { if (+n > van && a === sala.yoId) { const j = s.jugadores.find(q => q.id === de); recibir(j ? j.nombre : 'Un rival', Math.max(0, Number(c) || 0)); } }); st.vistos[de] = Math.max(van, ...l.map(x => +x[0] || 0)); });
}
function mercado(o) {
  const antes = Object.keys(R.EVENTOS).filter(k => op[k] === 'si'), hoy = Object.keys(R.EVENTOS).filter(k => o[k] === 'si'); op = Object.fromEntries(hoy.map(k => [k, 'si'])); if (antes.join() === hoy.join()) return;
  const b = $('mcEvento'); b.hidden = !hoy.length; b.textContent = hoy.map(k => R.EVENTOS[k].ico + ' ' + R.EVENTOS[k].nombre + ': ' + R.EVENTOS[k].texto).join('  ');
  const nuevo = hoy.find(k => !antes.includes(k)); if (nuevo) sonar.trueno(); avisar(nuevo ? R.EVENTOS[nuevo].ico + ' Tu docente cambió el mercado: ' + R.EVENTOS[nuevo].nombre.toLowerCase() + '.' : 'El mercado cambió: mira tus ventas.'); if (st.n) $('mcVenta').textContent = $$(R.venta(st.n, op));
}
sala.alCambiar(s => { if (!s) return; S = s; if (s.estado === 'fin') salaFin = s; mercado(s.op || {}); leerAtaques(s); despachar(); const p = $('mcPuesto'); p.hidden = !(s.yo && s.jugadores.length > 1); if (!p.hidden) p.textContent = '🏆 ' + s.yo.pos + '.º de ' + s.jugadores.length; });
const falta = () => { const d = S ? S.dura : sala.dura; return d ? Math.min(d, Math.ceil(d - (sala.hora() - sala.inicio) / 1000)) : null; };
setInterval(() => { const q = falta(); $('mcRelojCaja').hidden = q === null; if (q === null || terminado || cerrada || enCuenta) return; const v = Math.max(0, q); $('mcReloj').textContent = Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); $('mcRelojCaja').classList.toggle('poco', v <= 60); if (q <= 0) seAcabo(); }, 500);

/* Reloj en cero: nota sobre lo respondido si fue al menos la mitad; con menos, decide el docente (igual que en TRUEKES) */
function seAcabo() { if (terminado || cerrada) return; vel.interrumpir(); if (st.n && respondidas.size * 2 >= N) return finalizar(); detener('Se acabó el tiempo. Respondiste ' + respondidas.size + ' de ' + N + ' preguntas, menos de la mitad. Todavía no tienes nota; tu docente decide si la registra.'); }
function detener(t) { guardar(); cerrada = true; panel.querySelectorAll('button').forEach(b => { b.disabled = true; }); avisoCerrada(t); sesion.esperarNota(); }
function cerrarPartida(porHora) {
  if (terminado || cerrada) return; if (st.n && respondidas.size >= N) return finalizar(); const q = falta(); if (!porHora && q !== null && q <= 2) return seAcabo();
  vel.interrumpir(); if (porHora) { guardar(); cerrada = true; panel.querySelectorAll('button').forEach(b => { b.disabled = true; }); return avisoTiempo(respondidas.size, N); }
  detener('Tu docente cerró la sala. Tu avance quedó guardado: respondiste ' + respondidas.size + ' de ' + N + ' preguntas. Todavía no tienes nota; si tu docente te lo indica, vuelve a entrar con tu nombre y continúas donde ibas.');
}
sesion.alCerrarse(() => cerrarPartida(true)); sala.alCerrarse(() => cerrarPartida(false));
sala.mover(() => st.n ? { lugar: respondidas.size, dx: 0, dy: R.IDS.indexOf(st.n.est) + 1 + (st.n.seguro ? 10 : 0), puntos: st.n.dinero, prog: respondidas.size / N, llegada: 0 } : { lugar: 0, dx: 0, dy: 0, puntos: 0, prog: 0, llegada: 0 }, dormir);
podioEnJuego({ sala, ada: sesion.examen.titulo || '', curso: sesion.estudiante.curso, vel, jugando: () => !terminado && !cerrada, ocupado: () => false });

/* ══════════ Final ══════════ */
async function finalizar() {
  if (terminado) return; guardar(); terminado = true; const n = st.n, corta = respondidas.size < N, fin = sala.terminar();
  const res = await sesion.terminar({ sobre: corta ? 'respondidas' : undefined, sala: sala.id, metricas: { ...vel.metrica(), valor: Math.round(n.dinero), golpes: n.logrados } });
  $('juego').hidden = true; document.body.classList.add('en-final');
  sesion.mostrarResumen($('final'), res, { titulo: '¡CERRASTE LA CAJA!', subtitulo: 'Tu ' + personaje(st.tipo).nombre.toLowerCase() + ' terminó con ' + $$(n.dinero) + '.', datos: [[$$(n.dinero), 'Dinero'], [n.logrados + ' de ' + n.intentos, 'Rivales deducidos'], [$$(R.venta(n, op)), 'Venta por acierto']], extras: [...(vel.activa ? [['Tiempo de respuesta (aciertos)', vel.texto()]] : []), ['Dinero', $$(n.dinero)], ['Estrategia final', E[n.est].nombre], ['Preguntas extra (no cuentan)', st.extras]] });
  const r = R.resumen(n), t = el('div', 'ev-card mc-cierre'); t.append(el('h3', null, 'Cómo manejaste tu negocio'), ...r.textos.map(x => el('p', null, x)), el('p', 'mc-fb', '💡 ' + r.idea)); $('final').append(t);
  fin.then(s => { const c = tarjetaSala(salaFin || s, sala); if (c) $('final').append(c); }).catch(() => {});
}

/* ══════════ Arranque ══════════ */
const mudo = () => { $('mcMudo').textContent = estaMudo() ? '🔇' : '🔊'; }; mudo(); $('mcMudo').addEventListener('click', () => { alternarMudo(); mudo(); });
nivelSala(0.6); hud();
if (sala.salida) { limpiar('¡La cuadra abre ya!'); await salidaComun(sala, x => (x === 'ya' ? sonar.hito : sonar.energia)()); } enCuenta = false;
mostrar();
window.__mc = { st, R, sala, sesion, rivales, recibir, respondidas, mostrar, falta, get S() { return S; }, get op() { return op; }, get terminado() { return terminado; } };   /* solo para pruebas */
