/* Seis robots hackers y los iconos de las salidas, dibujados en SVG. Diseño propio, sin archivos de imagen. */
import { plata } from './reglas.js';
export const PERSONAJES = [
  { id: 'chip', nombre: 'Chip', color: '#39e58c', cabeza: 'cuadro' }, { id: 'bit', nombre: 'Bit', color: '#ff5fa2', cabeza: 'redonda' }, { id: 'cable', nombre: 'Cable', color: '#ffc53d', cabeza: 'monitor' },
  { id: 'radar', nombre: 'Radar', color: '#3cc8ff', cabeza: 'domo' }, { id: 'glitch', nombre: 'Glitch', color: '#b083ff', cabeza: 'rota' }, { id: 'capucha', nombre: 'Sombra', color: '#ff8148', cabeza: 'capucha' }
];
export const personaje = id => PERSONAJES.find(n => n.id === id) || PERSONAJES[0];
const T = '#04140b';
const CABEZA = {
  cuadro: c => `<path d="M-24-12h-6M-24-2h-6M24-12h6M24-2h6" stroke="${c}"/><rect x="-24" y="-26" width="48" height="40" rx="6" fill="${c}"/>`,
  redonda: c => `<path d="M0-28v-10"/><circle cy="-40" r="4.5" fill="#fff"/><circle cy="-6" r="25" fill="${c}"/><circle cx="-26" cy="-6" r="5" fill="#fff"/><circle cx="26" cy="-6" r="5" fill="#fff"/>`,
  monitor: c => `<path d="M-10-28l-10-14M10-28l10-14"/><rect x="-28" y="-29" width="56" height="42" rx="9" fill="${c}"/><circle cx="22" cy="8" r="2.4" fill="#fff"/>`,
  domo: c => `<path d="M0-30v-6"/><path d="M-13-44q13 14 26 0z" fill="#fff"/><path d="M-25 14v-20q0-24 25-24T25-6v20z" fill="${c}"/>`,
  rota: c => `<path d="M-26-26h30l-3 7h25v9h4v12h-6v12h-50V2h6v-9h-6z" fill="${c}"/><path d="M-32-14h8M24 6h9" stroke="${c}"/>`,
  capucha: c => `<path d="M-30 18q-6-58 30-58T30 18z" fill="#24443a"/><path d="M-24 14v-14q0-26 24-26T24 0v14z" fill="${c}"/>`
};
/* Robot entero centrado en 0,0 (los pies en y=62). cara: feliz | triste; brazos: ángulo hacia arriba */
export function figura(id, { cara = 'feliz', brazos = 20, pies = 0 } = {}) {
  const n = personaje(id), c = n.color, tr = cara === 'triste';
  return `<g stroke="${T}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <g fill="#5d7a70"><rect x="-14" y="${42 - pies}" width="11" height="16" rx="3"/><rect x="3" y="${42 + pies / 2}" width="11" height="16" rx="3"/></g><g fill="${c}"><rect x="-18" y="${54 - pies}" width="16" height="9" rx="4"/><rect x="2" y="${54 + pies / 2}" width="16" height="9" rx="4"/></g>
    <g fill="#8fb0a5"><g transform="rotate(${brazos} -17 22)"><rect x="-24" y="19" width="9" height="20" rx="4"/><circle cx="-19.5" cy="42" r="6" fill="${c}"/></g><g transform="rotate(${-brazos} 17 22)"><rect x="15" y="19" width="9" height="20" rx="4"/><circle cx="19.5" cy="42" r="6" fill="${c}"/></g></g>
    <rect x="-17" y="16" width="34" height="30" rx="7" fill="#dcefe7"/><rect x="-10" y="23" width="20" height="13" rx="2" fill="#0b2e1b"/><path d="M-6 32l3-5 3 4 3-6 3 7" fill="none" stroke="${c}" stroke-width="2"/>
    ${CABEZA[n.cabeza](c)}<rect x="-18" y="-19" width="36" height="25" rx="5" fill="#0b2e1b"/>
    <g fill="#d6ffe6" stroke="none">${tr ? '<path d="M-12-9l3-3 3 3-3 3zM6-9l3-3 3 3-3 3z"/>' : '<rect x="-11" y="-13" width="6" height="8"/><rect x="5" y="-13" width="6" height="8"/>'}</g><path d="${tr ? 'M-6 2l3-3h6l3 3' : 'M-7-2l3 4h8l3-4'}" fill="none" stroke="#d6ffe6" stroke-width="2.4"/></g>`;
}
/* Iconos de 12 × 12 píxeles; cada letra es un color */
const COLOR = { g: '#39e58c', c: '#0f5b36', b: '#d6ffe6', a: '#ffc53d', r: '#ff4d5e', o: '#9c2030', z: '#3cc8ff', n: '#0b2e1b', p: '#8fb0a5' };
const PIX = {
  cliente: '............|...aaaaaa...|..abbbbaaa..|.abaanaaaaa.|.abannnnaaa.|.abanaananaa|.aaannnnaaa.|.aaanaanaaa.|.aaannnnaaa.|..aaanaaaa..|...aaaaaa...|............',
  pedido: '............|..zzzzzzzz..|.zbbzbbzbbz.|zbbzbbbbzbbz|zzzzzzzzzzzz|.zbbzbbzbbz.|..zbbzzbbz..|...zbzzbz...|....zbbz....|.....zz.....|............|............',
  local: '.pppppppppp.|.pnnnnnnnnp.|.pngnnnnnnp.|.pnngnnnnnp.|.pngnggnnnp.|.pnnnnnnnnp.|.pppppppppp.|.....pp.....|...pppppp...|............|.bbbbbbbbbb.|.b.b.bb.b.b.',
  media: '............|.........ggg|..........gg|........gg.g|.......g....|...g..g.....|..g.gg......|.g..........|g...........|............|gggggggggggg|............',
  doble: '.....bb.....|....bbbb....|....brrb....|...bbrrbb...|...bbbbbb...|...bbzzbb...|..rbbzzbbr..|.rrbbbbbbrr.|.rr.bbbb.rr.|....aaaa....|.....aa.....|.....aa.....',
  competir: '...rrrrrr...|..rrrrrrrr..|.rrrrrrrrrr.|.rnnrrrrnnr.|.rnnnrrnnnr.|.rnnnrrnnnr.|.rrrrnnrrrr.|..rrrrrrrr..|...rbrbrb...|...brbrbr...|...rrrrrr...|............',
  seguro: '............|.zzzzzzzzzz.|.zbbbbzzzzz.|.zbbbbzzzzz.|.zbbbbzzzzz.|.zzzzzbbbbz.|.zzzzzbbbbz.|..zzzzbbbz..|..zzzzbbbz..|...zzzbbz...|....zzzz....|.....zz.....',
  cambiar: '............|..aaaa......|.aaaaaa.....|aa.nnaaaaaaa|aa.nnaaaaaaa|.aaaaaa.a.aa|..aaaa....a.|............|............|.g.g..g.g..g|..g....g..g.|.g.g..g.g..g',
  nada: '............|.pppppppp...|p........p..|...pppp...p.|..p....p....|.....pp.....|.....pp...r.|.........r.r|..........r.|.........r.r|............|............'
};
export const icono = id => '<svg class="mc-pix" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">' + PIX[id].split('|').map((f, y) => [...f].map((k, x) => COLOR[k] ? `<rect x="${x}" y="${y}" width="1.03" height="1.03" fill="${COLOR[k]}"/>` : '').join('')).join('') + '</svg>';

/* Página del docente: la red proyectada, con los doce primeros. Nunca muestra contraseñas */
export function mapaCuadra() {
  let caja = null, m = new Map();
  return {
    montar(c) { caja = c; c.classList.add('mc-mapa'); },
    pintar(js) {
      const l = js.slice(0, 12), ids = new Set(l.map(j => j.id)); m.forEach((e, k) => { if (!ids.has(k)) { e.remove(); m.delete(k); } });
      l.forEach((j, i) => {
        let e = m.get(j.id); if (!e) { e = document.createElement('div'); e.className = 'mc-lote'; e.innerHTML = '<svg viewBox="-40 -50 80 116">' + figura(j.personaje) + '</svg><b></b><span></span>'; caja.append(e); m.set(j.id, e); }
        e.style.order = i; e.classList.toggle('primero', j.pos === 1 && j.puntos > 0); e.classList.toggle('off', !j.activo); e.querySelector('b').textContent = j.pos + '. ' + j.nombre; e.querySelector('span').textContent = plata(j.puntos);
      });
    },
    limpiar() { m.forEach(e => e.remove()); m.clear(); }
  };
}
