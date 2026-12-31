/* «Cripto Cuadra»: solo en línea. Pantalla del estudiante; las reglas están en reglas.js y la evaluación en base/. */
import { JUEGO, LS } from '../base/config.js';
import { iniciarEvaluacion } from '../base/estudiante.js';
import { entrarSala, salaPara, salidaComun, avisoCerrada } from '../base/sala.js';
import { tarjetaSala } from '../base/sala-hud.js';
import { pintarEnVivo } from '../base/en-vivo-envio.js';
import { podioEnJuego } from '../base/podio.js';
import { avisoTiempo } from '../base/candado.js';
import { crearVelocidad } from '../base/velocidad.js';
import * as Store from '../base/store.js';
import * as R from './reglas.js';
import { PERSONAJES, personaje, figura, icono } from './personajes.js';
import { sonar, estaMudo, alternarMudo } from './sonido.js';
import { oirSala, nivelSala } from './musica.js';

const $ = id => document.getElementById(id), dormir = ms => new Promise(f => setTimeout(f, ms));
const el = (tag, cls, t) => { const e = document.createElement(tag); if (cls) e.className = cls; if (t != null) e.textContent = t; return e; };

/* ══════════ Portada ══════════ */
let tipo = personaje(localStorage.getItem(LS + 'pj')).id;
PERSONAJES.forEach(n => { const b = el('button', 'mc-neg'); b.type = 'button'; b.dataset.id = n.id; b.innerHTML = '<svg viewBox="-40 -50 80 118">' + figura(n.id) + '</svg>'; b.append(n.nombre); b.addEventListener('click', () => { tipo = n.id; localStorage.setItem(LS + 'pj', tipo); marcar(); sonar.energia(); }); $('mcNegocios').append(b); });
function marcar() { document.querySelectorAll('.mc-neg').forEach(b => { const si = b.dataset.id === tipo; b.classList.toggle('sel', si); b.setAttribute('aria-pressed', si); }); } marcar();
$('mcComo').addEventListener('click', () => { $('mcComoCapa').hidden = false; $('mcComoCerrar').focus(); });
$('mcComoCerrar').addEventListener('click', () => { $('mcComoCapa').hidden = true; $('mcComo').focus(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('mcComoCapa').hidden) $('mcComoCerrar').click(); });

const sesion = await iniciarEvaluacion({ raiz: $('inicio'), reglasExtra: 'Se juega en línea con tu curso. Si aciertas, minas cripto y abres una de tres salidas; si fallas, no minas. Se juega hasta que el reloj llegue a cero.' });
$('mcComoCapa').hidden = true;
const para = { ada: sesion.examen.codigo, curso: sesion.estudiante.curso, prueba: sesion.prueba };
/* Termina enseguida si aún no hay sala: se vuelve a llamar cuando el docente la abre */
let oyendo = false; const oir = () => { if (oyendo) return; oyendo = true; oirSala(para).catch(() => {}).then(() => { oyendo = false; }); }; oir();

/* ══════════ Solo en línea: sin una sala abierta no se empieza ══════════ */
async function esperarSala() {
  let ov = null, parar = false; sesion.alCerrarse(() => { parar = true; if (ov) ov.remove(); avisoTiempo(sesion.respondidas.length, sesion.preguntas.length); });
  while (!parar) {
    let v = null, red = true; try { v = await Store.getSala(); } catch (e) { red = false; }
    if (parar) break;
    if (salaPara(v, para)) { oir(); if (ov) { ov.remove(); ov = null; } const s = await entrarSala({ sesion, personaje: sesion.estadoGuardado ? sesion.estadoGuardado.tipo : tipo }); if (s && !s.solo) return s; }
    if (!ov) { ov = el('div', 'ev-overlay mc-sin-sala'); ov.innerHTML = '<div class="ev-card"><h2>ESPERA A TU DOCENTE</h2><p></p></div>'; document.body.append(ov); }
    ov.querySelector('p').textContent = red ? 'Cripto Cuadra se juega en línea, con todo el curso. Entrarás solo apenas tu docente abra la sala. No cierres esta página.' : 'No hay conexión. Seguimos intentando entrar a la sala.';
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
/* Sala nueva: las preguntas siguen donde iban, pero la cripto empieza de cero para todos, como en TRUEKES */
const sigue = !!st.salaId && st.salaId !== sala.id && respondidas.size > 0;
if (st.salaId !== sala.id) { if (st.salaId) Object.assign(st, { n: null, fase: 'clave', cajas: null, vecinos: [0, 1, 2].map(i => R.vecino(i, azar0)) }); st.salaId = sala.id; st.ataques = []; st.vistos = {}; }
const guardar = () => { if (!terminado) sesion.guardarEstado(st); };
let terminado = false, cerrada = false, S = null, salaFin = null, op = {}, enviar = false, botones = [], seguir = null, enCuenta = !!sala.salida, turnoP = 0;
const vel = crearVelocidad({ sesion, st, guardar }), panel = $('mcPanel'), $$ = R.plata, azarT = x => R.azarDe([sala.yoId, st.turno, x].join('·'));
/* La hora de la partida no depende del reloj del equipo: si alguien lo mueve (o el equipo durmió), se vuelve a preguntar al servidor */
let dif = sala.hora() - performance.now(), salto = Date.now() - performance.now(), midiendo = 0; const hora = () => performance.now() + dif;
function cuidarHora() {
  const t = performance.now(); if (Math.abs(Date.now() - t - salto) < 1500 || (midiendo && t - midiendo < 6000)) return; midiendo = t;
  Store.horaServidor().then(v => { v = Number(v); const p = performance.now(); if (v > 0 && p - t < 4000) { dif = v + (p - t) / 2 - p; salto = Date.now() - p; } }).catch(() => {});
}
const conLimite = (p, ms, si) => Promise.race([p.catch(() => si), dormir(ms).then(() => si)]);
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ══════════ Calle y datos ══════════ */
let vista = false, pintado = '',   /* vista: la pregunta en pantalla ya fue respondida */
  previo = {}, avisoT = 0;
function avisar(t, mal, ms = 4200) { const a = $('mcAviso'); a.textContent = t; a.classList.toggle('mal', !!mal); a.hidden = false; clearTimeout(avisoT); avisoT = setTimeout(() => { a.hidden = true; }, ms); }
function volar(t, mal) { const v = $('mcVuela'); v.textContent = t; v.className = 'mc-vuela'; void v.offsetWidth; v.className = 'mc-vuela va' + (mal ? ' mal' : ''); }
/* El dinero sube contando, como una caja registradora */
function dinero(v) {
  const b = $('mcCaja'), a = previo.d ?? v, c = b.parentElement; previo.d = v; clearInterval(previo.h); if (a === v || quieto) { b.textContent = $$(v); return; }
  c.classList.remove('sube', 'baja'); void c.offsetWidth; c.classList.add(v > a ? 'sube' : 'baja'); const t0 = performance.now(); previo.h = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / 600); b.textContent = $$(a + (v - a) * k); if (k === 1) { clearInterval(previo.h); setTimeout(() => c.classList.remove('sube', 'baja'), 500); } }, 40);
}
function hud(cara = 'feliz') {
  const n = st.n; if (cara !== pintado) { pintado = cara; $('mcLocal').innerHTML = '<svg viewBox="-40 -50 80 66">' + figura(st.tipo, { cara }) + '</svg>'; }
  $('mcPreg').textContent = Math.min(N, respondidas.size + (st.fase === 'pregunta' && !vista && respondidas.size < N ? 1 : 0)) + '/' + N;
  $('mcSecreto').hidden = !n; if (!n) return; dinero(n.dinero); $('mcVenta').textContent = $$(R.venta(n, op)); $('mcSecreto').textContent = 'clave: ' + R.escrita(n.est) + (n.seguro ? ' · cortafuegos' : '');
}
function mover(c) { const l = $('mcLocal'); l.classList.remove('sube', 'baja'); void l.offsetWidth; l.classList.add(c); }

/* ══════════ Panel ══════════ */
/* La música baja un poco para leer y sube al hackear, con un latido debajo */
let latidoH = 0;
function ambiente(cls) { const hack = /espia/.test(cls); nivelSala(/preg/.test(cls) ? 0.75 : hack ? 1.35 : 1); clearInterval(latidoH); if (hack) { sonar.latido(1); latidoH = setInterval(() => { if (terminado || cerrada) return clearInterval(latidoH); sonar.latido(1); }, 750); } }
function limpiar(titulo, texto, cls = '') { turnoP++; panel.textContent = ''; panel.className = 'mc-panel ' + cls; ambiente(cls); const bz = $('mcBarrido'); bz.classList.remove('va'); void bz.offsetWidth; bz.classList.add('va'); botones = []; seguir = null; panel.scrollTop = 0; if (document.activeElement === document.body) panel.focus({ preventScroll: true });   /* con teclado, Tab cae en la primera opción */
  if (titulo) panel.append(el('h2', null, titulo)); if (texto) panel.append(el('p', null, texto)); return turnoP; }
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
  if (st.fase === 'cajas' && st.cajas) return mostrarCajas(); if (st.fase === 'rival') return S ? elegirRival() : esperarRed(); if (st.fase === 'cambiar') return elegirClave(true); preguntar();
}
/* Al recargar justo antes de elegir rival todavía no se sabe quién está en la sala: se espera la primera lectura */
async function esperarRed() { hud(); const v = limpiar('CONECTANDO A LA RED…', null, 'mc-oscuro'); for (let k = 0; k < 40 && !S; k++) await dormir(250); if (v === turnoP && !cerrada && !terminado) elegirRival(); }
/* Una línea de la terminal, letra por letra. Devuelve false si la pantalla ya cambió */
const linea = (t, cls = 'mc-ln') => { const e = el('p', cls); panel.append(e); return escribir(e, t); };
async function elegirClave(nueva) {
  hud(); limpiar(null, null, 'mc-term'); const v = turnoP;
  if (!await linea(nueva ? 'CAMBIAR CONTRASEÑA' : 'BIENVENIDO, HACKER', 'mc-tit')) return;
  for (const t of nueva ? ['> Lo que sabían de ti ya no sirve.', '> Elige tu nueva contraseña:'] : ['> Usuario detectado: ' + personaje(st.tipo).nombre, sigue ? '> Sigues con ' + respondidas.size + ' de ' + N + ' preguntas. La cripto empieza de cero para todos.' : '> Conectando a la red del curso… listo', '> Si un rival descifra tu contraseña, se lleva parte de tu cripto.', '> Elige la tuya:']) if (!await linea(t)) return;
  opciones(R.paraElegir(azarT('clave'), nueva ? st.n.est : '').map(id => ({ id, titulo: R.escrita(id), al: async () => {
    if (v !== turnoP || botones.some(b => b.disabled)) return; botones.forEach(b => { b.disabled = true; b.classList.add(b.dataset.id === id ? 'elegida' : 'otra'); }); botones = []; sonar.etapa();
    if (nueva) R.cambiar(st.n, id); else st.n = R.nueva(id); st.fase = 'pregunta'; st.cajas = null; st.turno++; guardar(); hud();
    if (!await linea('> Contraseña guardada. Nadie más la ve.')) return; if (!nueva && !await linea('> Iniciando equipo de minería ▮▮▮▮▮▮▮▮ 100 %')) return; await dormir(quieto ? 100 : 450); if (v === turnoP && !cerrada && !terminado) preguntar();
  } })), 'mc-cinco');
}

/* ══════════ Preguntas: primero las de la evaluación; después, extras del mismo banco que no cambian la nota ══════════ */
function tomar() {
  const p = sesion.preguntas.find(x => !respondidas.has(x.pos)); if (p) return { q: p.q, options: p.options, pos: p.pos };
  let x = sesion.adicional(st.usadas, st.extra); if (!x) { st.usadas = []; x = sesion.adicional([], null); }
  if (x) { st.extra = x.id; return Object.assign(x, { extra: true }); }
  const v = sesion.preguntas[st.extras % N]; return { q: v.q, options: v.options, extra: true, responder: i => ({ ok: i === v.answerIdx, correctaIdx: v.answerIdx, explicacion: v.explanation }) };   /* el banco no tiene más: se repasan las mismas */
}
function preguntar() {
  st.fase = 'pregunta'; vista = false; const p = tomar(); limpiar(null, null, 'mc-preg'); hud();
  if (!p.extra) panel.append(vel.reloj(p.pos)); panel.append(el('h2', null, p.extra ? 'Pregunta extra: no cambia tu nota' : 'Pregunta ' + (respondidas.size + 1) + ' de ' + N), el('p', 'mc-q', p.q));
  opciones(p.options.map((o, i) => ({ titulo: 'ABCD'[i] + '. ', texto: o, al: () => responder(p, i) })), ''); botones.forEach((b, i) => { b.classList.add('c' + i); });
}
function responder(p, i) {
  if (st.fase !== 'pregunta' || botones.some(b => b.disabled)) return; let r;
  if (p.extra) { r = p.responder(i); st.extras++; if (p.id != null) st.usadas.push(p.id); st.extra = null; } else { if (respondidas.has(p.pos)) return; r = vel.contar(() => sesion.responder(p.pos, i)); respondidas.add(p.pos); }
  vista = true; const v = R.vender(st.n, r.ok, op), a = azarT('c'); st.vecinos.forEach(x => R.turnoVecino(x, a, op));
  if (r.ok) { st.fase = 'cajas'; st.cajas = R.cajas(st.n, a); if (!hayRivales()) st.cajas = st.cajas.map(c => c === 'competir' ? (st.cajas.includes('pedido') ? 'nada' : 'pedido') : c); } else st.turno++; guardar();
  botones.forEach((b, k) => { b.disabled = true; if (k === r.correctaIdx) b.classList.add('ok'); else if (k === i) b.classList.add('bad'); else b.classList.add('otra'); }); botones = [];
  (r.ok ? sonar.acierto : sonar.fallo)(); hud(r.ok ? 'feliz' : 'triste');
  if (r.ok) { volar('+' + $$(v) + (st.n.racha > 1 ? '  racha ×' + st.n.racha : '')); solo(mostrarCajas, 750); return; }
  panel.append(el('p', 'mc-fb bad', 'La correcta es la ' + 'ABCD'[r.correctaIdx] + '. No minaste.')); panel.classList.add('mc-fallo'); if (r.explicacion) panel.append(el('p', 'mc-exp', r.explicacion.replace(/\*\*/g, '')));
  continuar('SIGUIENTE ▸', () => { golpeVecino(); siguiente(); }, 2500);
}

/* ══════════ Las tres salidas ══════════ */
function mostrarCajas() {
  hud(); limpiar('ELIGE UNA SALIDA', null, 'mc-oscuro'); const f = el('div', 'mc-cajas');
  botones = st.cajas.map((id, i) => { const b = el('button', 'mc-caja'); b.type = 'button'; b.setAttribute('aria-label', 'Salida ' + (i + 1)); b.innerHTML = '<b>?</b>'; b.style.setProperty('--i', i); b.addEventListener('click', () => { if (!cerrada && !terminado) abrirCaja(i); }); f.append(b); return b; }); botones.ids = st.cajas.slice();
  panel.append(f, el('p', 'mc-pista', ' '));
}
function abrirCaja(i) {
  if (st.fase !== 'cajas') return; const id = st.cajas[i], C = R.CAJAS[id], bs = botones; botones = [];
  const res = id === 'competir' || id === 'cambiar' ? null : R.abrir(st.n, id, op); st.fase = id === 'competir' ? 'rival' : id === 'cambiar' ? 'cambiar' : 'listo'; if (st.fase === 'listo') { st.cajas = null; st.turno++; st.fase = 'pregunta'; } else { st.n.abiertas[id] = (st.n.abiertas[id] || 0) + 1; } guardar();
  bs.forEach((b, k) => { b.disabled = true; const D = R.CAJAS[k === i ? id : bs.ids[k]]; b.classList.add(k === i ? 'abierta' : 'pasada'); b.innerHTML = icono(k === i ? id : bs.ids[k]) + '<small>' + D.nombre + '</small>'; });
  const t = panel.querySelector('.mc-pista'); t.className = 'mc-pista grande'; t.textContent = res ? (res.suma ? '+' + $$(res.suma) + ' · ' : '') + res.texto : id === 'competir' ? 'Entra en el equipo de un rival y llévate parte de su cripto.' : 'Protégete: elige otra contraseña.';
  if (id === 'nada') sonar.sinEnergia(); else if (id === 'doble' || id === 'media' || id === 'local') sonar.hito(); else if (id === 'competir') sonar.alerta(); else sonar.energia();
  if (res && res.suma) volar('+' + $$(res.suma)); panel.querySelector('h2').textContent = C.nombre; hud(id === 'nada' ? 'triste' : 'feliz');
  solo(() => id === 'competir' ? elegirRival() : id === 'cambiar' ? elegirClave(true) : (golpeVecino(), preguntar()), id === 'local' || id === 'seguro' ? 2300 : 1700);
}

/* ══════════ Competir ══════════ */
const deSala = j => { const x = j && !j.fin && R.abrirSello(j.dy, sala.id + j.id); return x ? { id: j.id, nombre: j.nombre, tipo: j.personaje, dinero: j.puntos, ...x } : null; };
const enCalma = r => r.npc ? r.calma > hora() : !!r.calma;
const reales = () => (S ? S.jugadores : []).filter(j => j.id !== sala.yoId && j.activo).map(deSala).filter(Boolean);
/* Quien acaba de ser hackeado tiene un minuto de calma y no aparece: así nadie recibe todos los golpes ni sale cripto de la nada */
function rivales() {
  const todos = reales(), l = todos.filter(r => !r.calma);
  l.sort((a, b) => b.dinero - a.dinero); const ver = l.slice(0, 2), a = azarT('r'), resto = l.slice(2); while (ver.length < 5 && resto.length) ver.push(resto.splice(Math.floor(a() * resto.length), 1)[0]);   /* los dos primeros y tres al azar */
  return ver.concat(todos.length < 3 ? st.vecinos.slice(0, 3 - todos.length).filter(v => !enCalma(v)) : []).filter(r => r.dinero > 0);
}
const hayRivales = () => rivales().length > 0;
function elegirRival() {
  const l = rivales(); hud(); if (!l.length) { const b = R.abrir(st.n, 'cliente', op); limpiar('TODA LA RED ESTÁ PROTEGIDA', 'Acaban de hackear a tus rivales. A cambio, tu equipo resolvió un bloque: +' + $$(b.suma), 'mc-oscuro'); sonar.energia(); volar('+' + $$(b.suma)); st.fase = 'pregunta'; st.cajas = null; st.turno++; guardar(); hud(); return solo(preguntar, 2600); } limpiar('ELIGE A QUIÉN HACKEAR', null, 'mc-oscuro');
  opciones(l.map(r => ({ id: r.id, titulo: r.nombre, texto: $$(r.dinero) + (r.seguro ? ' · cortafuegos' : ''), extra: st.n.sabe[r.id] ? 'Antes usaba ' + R.escrita(st.n.sabe[r.id]) : '', al: () => adivinar(r.id) })), 'mc-riv');
  botones.forEach((b, i) => { const s = el('span', 'mc-cara'); s.innerHTML = '<svg viewBox="-40 -50 80 74">' + figura(l[i].tipo) + '</svg>'; b.prepend(s); });
}
const rivalDe = id => deSala((S ? S.jugadores : []).find(x => x.id === id)) || st.vecinos.find(v => v.id === id);
async function escribir(e, t) { const v = turnoP; if (quieto) { e.textContent = t; return true; } for (let i = 2; i <= t.length + 1; i += 2) { if (v !== turnoP) return false; e.textContent = t.slice(0, i); if (i % 6 === 2) sonar.tecla(); await dormir(22); } return v === turnoP; }
async function adivinar(id) {
  const r = rivalDe(id); if (!r) return elegirRival(); sonar.energia(); const q = R.acertijo(r, azarT('a' + id + r.est));
  limpiar(null, null, 'mc-term mc-espia'); if (!await linea('HACKEANDO A ' + r.nombre.replace(/\.$/, ''), 'mc-tit')) return; if (!await linea('> Pista: ' + q.pista, 'mc-ln mc-pistag')) return; if (!await linea('> ¿Cuál es su contraseña?')) return;
  opciones(q.opciones.map(x => ({ id: x, titulo: R.escrita(x), al: () => apostar(id, x, r.est) })), 'mc-tres');
}
/* Vale la contraseña de la que salió la pista, aunque el rival la cambie mientras tanto */
async function apostar(id, x, est) {
  if (st.fase !== 'rival' || botones.some(b => b.disabled)) return; botones.forEach(b => { b.disabled = true; b.classList.add(b.dataset.id === x ? 'elegida' : 'otra'); }); const bs = botones, t = turnoP; botones = [];
  const e = el('p', 'mc-ln'); panel.append(e); panel.scrollTop = panel.scrollHeight; await escribir(e, '> Procesando ▮▮▮▮▮▮▮▮▮▮▮▮'); await dormir(quieto ? 200 : 400); if (t !== turnoP || cerrada || terminado) return;
  const r = rivalDe(id), tarde = x === est && (!r || enCalma(r));   /* acertó, pero el rival ya salió o alguien lo hackeó antes: gana un bloque, no la cripto de nadie */
  if (tarde) { const b = R.abrir(st.n, 'cliente', op); st.fase = 'pregunta'; st.cajas = null; st.turno++; guardar(); e.className = 'mc-fb ok'; e.textContent = 'ACCESO CONCEDIDO'; const q = el('p', 'mc-ln', '> ' + (r ? 'Otro equipo entró un segundo antes.' : 'Ese equipo ya se desconectó.') + ' Te quedas con un bloque: +' + $$(b.suma)); e.after(q); sonar.hito(); volar('+' + $$(b.suma)); hud(); return solo(preguntar, 2800); }
  const f = R.competir(st.n, { ...(r || { id }), est }, x); st.fase = 'pregunta'; st.cajas = null; st.turno++; if (f.ok) { if (r.npc) R.sufrir(r, f.gana, hora()); else atacar(id, f.gana); } else if (st.n.sabe[id] === x) delete st.n.sabe[id]; guardar();
  bs.find(b => b.dataset.id === x).classList.add(f.ok ? 'ok' : 'bad'); e.className = 'mc-fb ' + (f.ok ? 'ok' : 'bad'); e.textContent = f.ok ? 'ACCESO CONCEDIDO: +' + $$(f.gana) : 'INCORRECTA'; if (!f.ok) { const q = el('p', 'mc-ln'); q.textContent = '> «' + R.escrita(x) + '» significa: ' + R.CLAVES[x]; e.after(q); }
  if (f.ok) { sonar.hito(); volar('+' + $$(f.gana)); } else sonar.fallo(); hud(f.ok ? 'feliz' : 'triste'); panel.scrollTop = panel.scrollHeight; solo(preguntar, f.ok ? 2200 : 3800);
}
/* Los negocios del juego solo compiten cuando completan la cuadra */
function golpeVecino() { const l = rivales().filter(r => r.npc); if (!l.length || st.n.aciertos < 5) return; const a = azarT('g'); if (a() < 0.06) recibir(l[Math.floor(a() * l.length)].nombre, R.botin(st.n)); }

/* ══════════ En línea: ataques, mercado, puesto y reloj ══════════
   Ataques en sala/viva/ev/<yo> = «n~víctima~dinero;…» con los 4 últimos: quien recibe aplica una sola vez cada n */
function atacar(id, cuanto) { st.ataques = st.ataques.concat([[++st.k, id, cuanto].join('~')]).slice(-4); enviar = true; despachar(); }
let enviando = false;
async function despachar() { if (!enviar || enviando) return; enviando = true; const t = st.ataques.join(';'); if (await sala.evento(t)) enviar = t !== st.ataques.join(';'); enviando = false; }
function recibir(quien, cuanto) {
  const k = R.sufrir(st.n, cuanto, hora()); if (!k) return; guardar(); sonar.alerta(); mover('baja'); volar('−' + $$(k), true); hud('triste'); document.body.classList.add('mc-golpe'); setTimeout(() => { document.body.classList.remove('mc-golpe'); if (!terminado) hud(); }, 1800);
  avisar('INTRUSIÓN: ' + quien + ' descifró tu contraseña y te robó ' + $$(k), true, 5000);
}
let revisado = false;
function leerAtaques(s) {
  if (terminado || cerrada) return;
  /* Al volver a entrar (también desde otro equipo) la cuenta de ataques sigue desde lo que ya está en la sala, y sale el que no alcanzó a enviarse */
  if (!revisado) { revisado = true; const mio = String((s.ev || {})[sala.yoId] || ''); st.k = Math.max(st.k, ...mio.split(';').map(x => parseInt(x, 10) || 0)); if (st.ataques.length && mio !== st.ataques.join(';')) enviar = true; }
  if (!st.n) return;
  Object.entries(s.ev || {}).forEach(([de, txt]) => { if (de === sala.yoId) return; const l = String(txt).split(';').map(x => x.split('~')), van = st.vistos[de] || 0; l.forEach(([n, a, c]) => { if (+n > van && a === sala.yoId) { const j = s.jugadores.find(q => q.id === de); recibir(j ? j.nombre : 'Un rival', Math.max(0, Number(c) || 0)); } }); st.vistos[de] = Math.max(van, ...l.map(x => +x[0] || 0)); });
}
function mercado(o) {
  const antes = Object.keys(R.EVENTOS).filter(k => op[k] === 'si'), hoy = Object.keys(R.EVENTOS).filter(k => o[k] === 'si'); op = Object.fromEntries(hoy.map(k => [k, 'si'])); if (antes.join() === hoy.join()) return;
  const b = $('mcEvento'); b.hidden = !hoy.length; b.textContent = hoy.length > 1 ? hoy.map(k => R.EVENTOS[k].nombre + ' ' + R.EVENTOS[k].corto).join(' · ') : hoy.map(k => '[' + R.EVENTOS[k].ico + '] ' + R.EVENTOS[k].nombre + ': ' + R.EVENTOS[k].texto).join('');
  const nuevo = hoy.find(k => !antes.includes(k)); if (nuevo) sonar.trueno(); avisar(nuevo ? 'Tu docente cambió el mercado: ' + R.EVENTOS[nuevo].nombre.toLowerCase() + '.' : 'El mercado cambió: mira cuánto minas.'); if (st.n) $('mcVenta').textContent = $$(R.venta(st.n, op));
}
sala.alCambiar(s => { if (!s) return; S = s; if (s.estado === 'fin') salaFin = s; mercado(s.op || {}); leerAtaques(s); despachar(); const p = $('mcPuesto'); p.hidden = !(s.yo && s.jugadores.length > 1); if (!p.hidden) p.textContent = s.yo.pos + '.º de ' + s.jugadores.length; });
const falta = () => { const d = S ? S.dura : sala.dura; return d ? Math.min(d, Math.ceil(d - (hora() - sala.inicio) / 1000)) : null; };
setInterval(() => { cuidarHora(); const q = falta(); $('mcRelojCaja').hidden = q === null; if (q === null || terminado || cerrada || enCuenta) return; const v = Math.max(0, q); $('mcReloj').textContent = Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); $('mcRelojCaja').classList.toggle('poco', v <= 60); if (q <= 0) seAcabo(); }, 500);

/* Reloj en cero: nota sobre lo respondido si fue al menos la mitad; con menos, decide el docente (igual que en TRUEKES) */
function seAcabo(cerro = false) { if (terminado || cerrada) return; vel.interrumpir(); if (st.n && respondidas.size * 2 >= N) return finalizar(cerro); detener('Se acabó el tiempo. Respondiste ' + respondidas.size + ' de ' + N + ' preguntas, menos de la mitad. Todavía no tienes nota; tu docente decide si la registra.'); }
function detener(t) { guardar(); cerrada = true; panel.querySelectorAll('button').forEach(b => { b.disabled = true; }); avisoCerrada(t); sesion.esperarNota(); }
function cerrarPartida(porHora) {
  if (terminado || cerrada) return; if (st.n && respondidas.size >= N) return finalizar(!porHora); const q = falta(); if (!porHora && q !== null && q <= 2) return seAcabo(true);
  vel.interrumpir(); if (porHora) { guardar(); cerrada = true; panel.querySelectorAll('button').forEach(b => { b.disabled = true; }); return avisoTiempo(respondidas.size, N); }
  detener('Tu docente cerró la sala. Tu avance quedó guardado: respondiste ' + respondidas.size + ' de ' + N + ' preguntas. Todavía no tienes nota; si tu docente te lo indica, vuelve a entrar con tu nombre y continúas donde ibas.');
}
sesion.alCerrarse(() => cerrarPartida(true)); sala.alCerrarse(() => cerrarPartida(false));
sala.mover(() => st.n ? { lugar: respondidas.size, dx: 0, dy: R.sellar(st.n, sala.id + sala.yoId, hora()), puntos: st.n.dinero, prog: respondidas.size / N, llegada: 0 } : { lugar: 0, dx: 0, dy: 0, puntos: 0, prog: 0, llegada: 0 }, dormir);
/* Pantalla en vivo del docente: este juego no tiene lienzo, así que se dibuja un resumen de la jugada. Nunca lleva la pregunta, las opciones, la pista ni la contraseña */
const caraViva = {}; function caraDe(c) { const k = st.tipo + c; if (!caraViva[k]) { const i = caraViva[k] = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="472" viewBox="-40 -50 80 118">' + figura(st.tipo, { cara: c }) + '</svg>'); } return caraViva[k]; }
pintarEnVivo((x, w, h) => {
  const t = performance.now() / 1000, n = st.n, hack = panel.classList.contains('mc-espia') || st.fase === 'rival', cajas = st.fase === 'cajas' && panel.querySelector('.mc-cajas'), golpe = document.body.classList.contains('mc-golpe');
  const dice = terminado ? 'Partida terminada' : golpe ? '¡Lo hackearon!' : !n || st.fase === 'clave' || st.fase === 'cambiar' ? 'Elige su contraseña' : hack ? 'Hackea a un rival' : cajas ? 'Elige una salida' : vista ? 'Revisa su respuesta' : 'Responde una pregunta', tono = golpe ? '#ff5b6e' : hack ? '#ffb347' : '#39ff9c';
  x.fillStyle = '#06130f'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(57,255,156,.13)'; x.lineWidth = 1; for (let i = 0; i < 17; i++) { x.beginPath(); x.moveTo(i * 40, 0); x.lineTo(i * 40, h); x.stroke(); } for (let i = 0; i < 10; i++) { const y = (i * 40 + t * 14) % h; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke(); }
  const c = caraDe(golpe ? 'triste' : pintado || 'feliz'); if (c.complete && c.naturalWidth) x.drawImage(c, 30 + (golpe ? Math.sin(t * 60) * 5 : 0), 60 + Math.sin(t * 3) * 5, 163, 240);
  x.textAlign = 'left'; x.fillStyle = tono; x.font = '800 30px ui-monospace, Menlo, Consolas, monospace'; x.fillText(dice, 225, 88, 395); x.fillStyle = '#fff'; x.font = '900 58px ui-monospace, Menlo, Consolas, monospace'; x.fillText($('mcCaja').textContent, 225, 162, 395);
  x.fillStyle = '#a9d8c4'; x.font = '600 20px ui-monospace, Menlo, Consolas, monospace'; x.fillText('por acierto ' + $('mcVenta').textContent + (n && n.racha > 1 ? ' · racha ×' + n.racha : ''), 225, 196, 395);
  for (let i = 0; i < N; i++) { const a = 390 / N; x.fillStyle = i < respondidas.size ? '#39ff9c' : 'rgba(255,255,255,.18)'; x.fillRect(225 + i * a, 216, a - 4, 12); } x.fillStyle = '#fff'; x.font = '700 18px ui-monospace, Menlo, Consolas, monospace'; x.fillText(respondidas.size + ' de ' + N + ' preguntas', 225, 252);
  if (cajas) [...cajas.children].slice(0, 3).forEach((b, i) => { x.fillStyle = b.classList.contains('abierta') ? '#ffd95e' : '#14402f'; x.fillRect(225 + i * 100, 270, 86, 66); x.strokeStyle = tono; x.lineWidth = 3; x.strokeRect(225 + i * 100, 270, 86, 66); x.fillStyle = b.classList.contains('abierta') ? '#06130f' : tono; x.font = '900 34px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.fillText(b.classList.contains('abierta') ? '✓' : '?', 268 + i * 100, 315); });
});
podioEnJuego({ sala, ada: sesion.examen.titulo || '', curso: sesion.estudiante.curso, vel, jugando: () => !terminado && !cerrada, ocupado: () => false });

/* El mismo estudiante entró en otro equipo o en otra pestaña: sigue allí, y esta copia se detiene sin tocar la nota ni la sala */
function otroEquipo() { cerrada = true; vel.interrumpir(); sala.soltar(); panel.querySelectorAll('button').forEach(b => { b.disabled = true; }); avisoCerrada('Tu partida se abrió en otro equipo o en otra pestaña, o tu docente la reinició. Continúa allí: lo que respondiste está guardado. Si quieres seguir aquí, vuelve al inicio y entra con tu nombre.'); document.querySelector('.sala-cerrada h2').textContent = 'SIGUES EN OTRO LADO'; }
setInterval(async () => { if (terminado || cerrada) return; if (!await conLimite(sesion.sigueMio(), 6000, true) && !terminado && !cerrada) otroEquipo(); }, 10000);

/* ══════════ Final ══════════ */
/* cerro: la sala ya se cerró. Vale la cripto del podio, para que pantalla, Excel y podio digan lo mismo */
async function finalizar(cerro) {
  if (terminado) return; guardar(); terminado = true; clearInterval(latidoH); nivelSala(0.75); panel.querySelectorAll('button').forEach(b => { b.disabled = true; });
  if (!await conLimite(sesion.sigueMio(), 3000, true)) return otroEquipo();
  const n = st.n, corta = respondidas.size < N; if (cerro) { const c = await conLimite(Store.getSalaCierre(), 4000, null), yo = c && c.id === sala.id && Object.values(c.j || {}).find(j => j && j.id === sala.yoId); if (yo) n.dinero = Number(yo.puntos) || 0; }
  despachar(); const fin = sala.terminar();
  const res = await sesion.terminar({ sobre: corta ? 'respondidas' : undefined, sala: sala.id, metricas: { ...vel.metrica(), valor: Math.round(n.dinero), golpes: n.logrados } });
  $('juego').hidden = true; document.body.classList.add('en-final');
  sesion.mostrarResumen($('final'), res, { titulo: 'CONEXIÓN CERRADA', subtitulo: personaje(st.tipo).nombre + ' terminó con ' + $$(n.dinero) + '.', datos: [[$$(n.dinero), 'Cripto'], [n.logrados + ' de ' + n.intentos, 'Hackeos logrados'], [$$(R.venta(n, op)), 'Por acierto']], extras: [...(vel.activa ? [['Tiempo de respuesta (aciertos)', vel.texto()]] : []), ['Cripto', $$(n.dinero)], ['Contraseña final', R.escrita(n.est)], ['Preguntas extra (no cuentan)', st.extras]] });
  const r = R.resumen(n), t = el('div', 'ev-card mc-cierre'); t.append(el('h3', null, 'Registro de tu partida'), ...r.textos.map(x => el('p', null, x)), el('p', 'mc-fb', '> ' + r.idea)); $('final').append(t);
  fin.then(s => { const c = tarjetaSala(salaFin || s, sala); if (c) $('final').append(c); }).catch(() => {});
}

/* ══════════ Arranque ══════════ */
const mudo = () => { $('mcMudo').textContent = estaMudo() ? '🔇' : '🔊'; }; mudo(); $('mcMudo').addEventListener('click', () => { alternarMudo(); mudo(); });
hud();
if (sala.salida) { limpiar('CONECTANDO…'); await salidaComun(sala, x => (x === 'ya' ? sonar.hito : sonar.energia)()); } enCuenta = false;
mostrar();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__mc = { st, R, sala, sesion, rivales, recibir, respondidas, mostrar, falta, get S() { return S; }, get op() { return op; }, get terminado() { return terminado; } };   /* solo para pruebas */
