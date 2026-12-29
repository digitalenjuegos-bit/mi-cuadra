/* Los seis negocios, dibujados en SVG: personaje, local y clientes. Diseño propio, sin archivos de imagen. */
import { plata } from './reglas.js';
export const NEGOCIOS = [
  { id: 'panaderia', nombre: 'Panadería', lema: 'Pan caliente a toda hora', color: '#e8862e', toldo: '#fff1d6', pared: '#f6c98b', piel: '#c98a5b', pelo: '#3a2418', gorro: 'chef' },
  { id: 'heladeria', nombre: 'Heladería', lema: 'Un gusto para cada antojo', color: '#ff6fa5', toldo: '#fff', pared: '#ffd3e4', piel: '#e6ad82', pelo: '#7a3b1d', gorro: 'cinta' },
  { id: 'taller', nombre: 'Taller de bicis', lema: 'Como nueva en un día', color: '#2f8fdc', toldo: '#e8f4ff', pared: '#a9cdea', piel: '#8d5a3a', pelo: '#1d1512', gorro: 'gorra' },
  { id: 'jugos', nombre: 'Juguería', lema: 'Fruta fresca de la costa', color: '#25a86b', toldo: '#f4ffd9', pared: '#bfe8b5', piel: '#d49a6a', pelo: '#22160f', gorro: 'panuelo' },
  { id: 'libreria', nombre: 'Librería', lema: 'Historias por página', color: '#7a5bd6', toldo: '#f3ecff', pared: '#cfc0f2', piel: '#f0c39c', pelo: '#a4622a', gorro: 'gafas' },
  { id: 'floristeria', nombre: 'Floristería', lema: 'Color para cada ocasión', color: '#d9434e', toldo: '#ffecec', pared: '#ffd0a8', piel: '#a86f48', pelo: '#2a1a12', gorro: 'flor' }
];
export const personaje = id => NEGOCIOS.find(n => n.id === id) || NEGOCIOS[0];
const T = '#2b2140';   /* tinta del contorno */

/* Lo que vende cada uno, en un cuadro de 30 × 30 centrado en 0,0 */
const COSA = {
  panaderia: '<path d="M-13 4q0-12 13-12t13 12q0 6-13 6t-13-6z" fill="#e3a04a"/><path d="M-6-3l3 6M0-5l3 7M6-3l3 5" stroke-width="2"/>',
  heladeria: '<path d="M-7 1L0 15 7 1z" fill="#e3a04a"/><circle cy="-4" r="8" fill="#ff9cc4"/><circle cx="3" cy="-11" r="4" fill="#d9434e"/>',
  taller: '<g fill="none" stroke-width="2.6"><circle cx="-8" cy="5" r="6"/><circle cx="8" cy="5" r="6"/><path d="M-8 5l5-10h8l3 10M-3-5l3 10 5-10M5-5l1-4h4"/></g>',
  jugos: '<path d="M-8-6H8L5 13H-5z" fill="#ffb52e"/><path d="M1-6l4-9" stroke-width="2.6"/><circle cx="-7" cy="-7" r="5" fill="#9bd63b"/>',
  libreria: '<rect x="-12" y="-8" width="7" height="20" rx="1" fill="#d9434e"/><rect x="-4" y="-11" width="7" height="23" rx="1" fill="#2f8fdc"/><path d="M5-6l7-2 4 18-7 2z" fill="#ffd23f"/>',
  floristeria: '<path d="M0 14V0" stroke="#25a86b" stroke-width="3"/><g fill="#ff6fa5"><circle cy="-11" r="5"/><circle cx="7" cy="-5" r="5"/><circle cx="4" cy="3" r="5"/><circle cx="-4" cy="3" r="5"/><circle cx="-7" cy="-5" r="5"/></g><circle cy="-4" r="4" fill="#ffd23f"/>'
};
const GORRO = {
  chef: () => '<path d="M-15-20q-8-14 6-16 3-9 10-6 9-6 13 4 10 3 2 18z" fill="#fff"/>',
  cinta: n => `<path d="M-18-14q18-12 36 0" fill="none" stroke="${n.color}" stroke-width="6"/><circle cx="14" cy="-20" r="5" fill="${n.color}"/>`,
  gorra: n => `<path d="M-18-13q2-18 18-18t18 18z" fill="${n.color}"/><path d="M10-14h16q2 5-4 5H10z" fill="${n.color}"/>`,
  panuelo: n => `<path d="M-19-10q3-20 19-20t19 20q-19-9-38 0z" fill="${n.color}"/><circle cx="-6" cy="-21" r="2" fill="#fff" stroke="none"/><circle cx="6" cy="-23" r="2" fill="#fff" stroke="none"/>`,
  gafas: () => '<g fill="#ffffff88" stroke-width="2.4"><circle cx="-8" cy="0" r="6.5"/><circle cx="8" cy="0" r="6.5"/><path d="M-2 0h4"/></g>',
  flor: () => '<g transform="translate(14 -17)" fill="#ffd23f"><circle cy="-5" r="4"/><circle cx="5" r="4"/><circle cy="5" r="4"/><circle cx="-5" r="4"/><circle r="3" fill="#fff"/></g>'
};
/* Personaje de medio cuerpo o entero, centrado en 0,0 (los pies en y=62). cara: feliz | triste; brazos: ángulo hacia arriba */
export function figura(id, { cara = 'feliz', brazos = 20, pies = 0 } = {}) {
  const n = personaje(id);
  return `<g stroke="${T}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <g fill="#37466b"><rect x="-13" y="${38 - pies}" width="11" height="22" rx="5"/><rect x="2" y="${38 + pies / 2}" width="11" height="22" rx="5"/></g>
    <g fill="${n.piel}"><g transform="rotate(${brazos} -17 20)"><rect x="-23" y="17" width="10" height="26" rx="5"/></g><g transform="rotate(${-brazos} 17 20)"><rect x="13" y="17" width="10" height="26" rx="5"/></g></g>
    <path d="M-18 46V24q0-10 18-10t18 10v22q-18 6-36 0z" fill="#fff"/><path d="M-12 24h24v23q-12 4-24 0z" fill="${n.color}"/>
    <path d="M-20-4q-3-24 20-24t20 24q2 8-4 12h-32q-6-4-4-12z" fill="${n.pelo}"/>
    <rect x="-18" y="-19" width="36" height="34" rx="16" fill="${n.piel}"/>
    <g fill="${T}" stroke="none"><circle cx="-7" cy="-1" r="3"/><circle cx="7" cy="-1" r="3"/></g><g fill="#ff7d6b" opacity=".45" stroke="none"><circle cx="-12" cy="6" r="3.4"/><circle cx="12" cy="6" r="3.4"/></g>
    <path d="${cara === 'triste' ? 'M-5 9q5-5 10 0' : 'M-6 5q6 8 12 0'}" fill="${cara === 'triste' ? 'none' : '#fff'}" stroke-width="2.4"/>${GORRO[n.gorro](n)}</g>`;
}
/* Local completo en un cuadro de 220 × 230. nivel 0–5: letrero encendido, plantas, segundo piso, luces y bandera */
export function local(id, { nivel = 0, cara = 'feliz', conDuenio = true } = {}) {
  const n = personaje(id), piso2 = nivel >= 3, y0 = piso2 ? 8 : 52;
  const rayas = Array.from({ length: 8 }, (_, i) => `<path d="M${20 + i * 22.5} 92h22.5v18q-11.2 12-22.5 0z" fill="${i % 2 ? n.toldo : n.color}"/>`).join('');
  return `<svg viewBox="0 0 220 230" role="img" aria-label="${n.nombre}"><g stroke="${T}" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round">
    ${piso2 ? `<rect x="30" y="${y0}" width="160" height="60" rx="6" fill="${n.pared}"/>${[52, 96, 140].map(x => `<rect x="${x}" y="${y0 + 14}" width="28" height="24" rx="4" fill="#ffeaa3"/><path d="M${x} ${y0 + 26}h28" stroke-width="2"/>`).join('')}` : ''}
    <rect x="24" y="64" width="172" height="156" rx="8" fill="${n.pared}"/>
    <rect x="42" y="56" width="136" height="30" rx="9" fill="${nivel >= 1 ? '#ffd23f' : '#fff'}"/><text x="110" y="77" text-anchor="middle" font-size="${n.nombre.length > 11 ? 14 : 17}" font-weight="900" fill="${T}" stroke="none" font-family="inherit">${n.nombre.toUpperCase()}</text>
    <rect x="38" y="112" width="102" height="66" rx="5" fill="#dff4ff"/><rect x="150" y="116" width="36" height="104" rx="5" fill="${n.color}"/><circle cx="158" cy="170" r="2.6" fill="#ffd23f"/><rect x="156" y="124" width="24" height="30" rx="4" fill="#dff4ff"/>
    ${conDuenio ? `<svg x="38" y="112" width="102" height="66" viewBox="38 112 102 66"><g transform="translate(72 150) scale(.98)">${figura(id, { cara, brazos: cara === 'triste' ? 10 : 35 })}</g></svg>` : ''}
    <rect x="34" y="176" width="110" height="12" rx="4" fill="#b9773f"/><rect x="40" y="188" width="98" height="32" fill="#d99a5b"/>
    ${[116, ...(nivel >= 1 ? [58] : []), ...(nivel >= 4 ? [87] : [])].map(x => `<g transform="translate(${x} 163) scale(.82)">${COSA[id]}</g>`).join('')}
    ${rayas}
    ${nivel >= 2 ? `<g><path d="M6 220l3-18h16l3 18z" fill="#c9693c"/><path d="M17 202q-18-12-8-26 6 4 8 14 2-12 10-14 6 14-10 26z" fill="#37b36c"/></g><g><path d="M194 220l3-18h14l3 18z" fill="#c9693c"/><path d="M204 202q-14-10-6-24 5 4 6 12 2-10 8-12 6 14-8 24z" fill="#37b36c"/></g>` : ''}
    ${nivel >= 4 ? `<path d="M26 ${y0 + 2}q42 18 84 0t84 0" fill="none" stroke-width="2"/>${[40, 62, 84, 128, 150, 172].map((x, i) => `<circle cx="${x}" cy="${y0 + 9 + (i % 3 === 1 ? 3 : 0)}" r="4.4" fill="${['#ffd23f', '#ff6fa5', '#53a8ff'][i % 3]}" stroke-width="2"/>`).join('')}` : ''}
    ${nivel >= 5 ? `<path d="M176 ${y0}V${y0 - 6}" /><g transform="translate(110 ${y0 + 1})"><path d="M0-7l3 5 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#ffd23f"/></g>` : ''}
  </g></svg>`;
}
const ROPA = ['#ff8a5c', '#53a8ff', '#ffd23f', '#45d6a8', '#b388ff', '#ff6fa5', '#7bc74d'], PIEL = ['#8d5a3a', '#c98a5b', '#e6ad82', '#f0c39c', '#a86f48'], PELO = ['#22160f', '#5b3319', '#a4622a', '#3a2418'];
export const gente = i => `<svg viewBox="-16 -24 32 64" aria-hidden="true"><g stroke="${T}" stroke-width="2.4" stroke-linejoin="round"><rect x="-8" y="22" width="6" height="14" rx="3" fill="#37466b"/><rect x="2" y="22" width="6" height="14" rx="3" fill="#37466b"/><path d="M-10 26V10q0-7 10-7t10 7v16z" fill="${ROPA[i % 7]}"/><path d="M-12-6q-1-15 12-15T12-6z" fill="${PELO[i % 4]}"/><rect x="-10" y="-15" width="20" height="19" rx="9" fill="${PIEL[(i * 3) % 5]}"/><g fill="${T}" stroke="none"><circle cx="-4" cy="-5" r="1.7"/><circle cx="4" cy="-5" r="1.7"/></g></g></svg>`;

/* Página del docente: la cuadra proyectada, con el local de los doce primeros. Nunca muestra estrategias */
export function mapaCuadra() {
  let caja = null, m = new Map();
  return {
    montar(c) { caja = c; c.classList.add('mc-mapa'); },
    pintar(js) {
      const l = js.slice(0, 12), ids = new Set(l.map(j => j.id)); m.forEach((e, k) => { if (!ids.has(k)) { e.remove(); m.delete(k); } });
      l.forEach((j, i) => {
        let e = m.get(j.id); if (!e) { e = document.createElement('div'); e.className = 'mc-lote'; e.innerHTML = local(j.personaje, { nivel: 1 }) + '<b></b><span></span>'; caja.append(e); m.set(j.id, e); }
        e.style.order = i; e.classList.toggle('primero', j.pos === 1 && j.puntos > 0); e.classList.toggle('off', !j.activo); e.querySelector('b').textContent = j.pos + '. ' + j.nombre; e.querySelector('span').textContent = plata(j.puntos);
      });
    },
    limpiar() { m.forEach(e => e.remove()); m.clear(); }
  };
}
