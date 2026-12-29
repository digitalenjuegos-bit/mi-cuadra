/* Música de «Cripto Cuadra»: electrónica oscura de ambiente hacker. Composición propia, calculada aquí, sin archivos ni grabaciones.
   Los cuatro ids son los que usa musica.js: mercado = espera y podio · d1 = primera mitad · d2 = segunda mitad · d3 = último minuto.
   Cada compás tiene 16 pasos. bajo: semitonos sobre la raíz (. = silencio) · arp: notas del acorde (0-2, 3-5 una octava arriba) */
export const TEMAS = {
  mercado: { nombre: 'Conexión', bpm: 84, compases: 16, acordes: 'Am Am F F Dm Dm E E', bajo: ['0.......0.....0.', '0.......0...7...'], arp: '0..2..4...5..1..', bombo: 'x.........x.....', palma: '................', hat: '....x.......x...', corte: 420, pad: 0.075, arpV: 0.05, bajoV: 0.17 },
  d1: { nombre: 'Infiltración', bpm: 112, compases: 32, acordes: 'Am Am F G Am Am Dm E', bajo: ['0.00.00.0.00.0c0', '0.00.0c00.00.7c0'], arp: '0.24.2.5.42.0.1.', bombo: 'x...x...x...x...', palma: '....x.......x...', hat: '..x...x...x...xx', corte: 700, pad: 0.05, arpV: 0.055, bajoV: 0.17,
    voz: ['A4:6 C5:2 E5:8', 'D5:6 C5:2 A4:8', 'F4:6 A4:2 C5:8', 'B4:6 D5:2 G4:8', 'A4:6 E5:2 G5:8', 'E5:4 D5:4 C5:8', 'D5:6 F5:2 A5:8', 'G#5:8 E5:8'] },
  d2: { nombre: 'Alerta de intrusión', bpm: 126, compases: 32, acordes: 'Am A# Am G Am A# F E', bajo: ['0c00c00c0c00c0cc', '0c00c00c0c0c7c0c'], arp: '024542024542153.', bombo: 'x...x...x...x.x.', palma: '....x.......x...', hat: 'x.xxx.xxx.xxx.xx', corte: 1050, pad: 0.045, arpV: 0.06, bajoV: 0.165,
    voz: ['E5:3 E5:3 C5:2 A4:8', 'F5:3 F5:3 D5:2 A#4:8', 'E5:3 A5:3 G5:2 E5:8', 'D5:3 G5:3 F5:2 D5:8', 'A5:3 A5:3 E5:2 C5:8', 'A#5:3 F5:3 D5:2 F5:8', 'C6:3 A5:3 F5:2 A5:8', 'B5:4 G#5:4 E5:8'] },
  d3: { nombre: 'Último minuto', bpm: 140, compases: 32, acordes: 'Dm Dm A# A Dm Dm Gm A', bajo: ['0c0c0c0c0c0c0c0c', '0c0c0c0c0c7c0c7c'], arp: '0245424502454254', bombo: 'x...x...x...x.xx', palma: '....x.......x.xx', hat: 'xxxxxxxxxxxxxxxx', corte: 1500, pad: 0.04, arpV: 0.06, bajoV: 0.16, sirena: true,
    voz: ['D5:2 D5:2 F5:2 D5:2 A5:8', 'G5:2 F5:2 E5:2 F5:2 D5:8', 'A#5:2 A5:2 F5:2 D5:2 F5:8', 'E5:2 G5:2 A5:2 C#6:2 A5:8', 'D6:2 D6:2 A5:2 F5:2 D5:8', 'F5:2 A5:2 D6:2 F6:2 D6:8', 'G5:2 A#5:2 D6:2 A#5:2 G5:8', 'C#6:4 E6:4 A5:8'] }
};
export const NOMBRES = Object.fromEntries(Object.entries(TEMAS).map(([k, t]) => [k, t.nombre]));
export const HZ = 32000;
const N = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'], midi = n => N.indexOf(n.slice(0, -1)) + 12 * (Number(n.slice(-1)) + 1), hz = m => 440 * Math.pow(2, (m - 69) / 12);
const acorde = a => { const menor = a.endsWith('m'), r = N.indexOf(menor ? a.slice(0, -1) : a); return [r, r + (menor ? 3 : 4), r + 7]; };
const pasoDe = T => Math.round(HZ * 15 / T.bpm);
export const duracion = id => pasoDe(TEMAS[id]) * 16 * TEMAS[id].compases / HZ;
/* Devuelve el tema como muestras. respiro(): pausa entre compases para no frenar el juego */
export async function componer(id, respiro = null) {
  const T = TEMAS[id], paso = pasoDe(T), L = paso * 16 * T.compases, S = new Float32Array(L);
  const blep = (t, d) => t < d ? (t /= d, t + t - t * t - 1) : t > 1 - d ? (t = (t - 1) / d, t * t + t + t + 1) : 0;
  /* Sierra con filtro que se cierra: bajo, arpegio y voz. eco: pasos hasta la repetición */
  const sierra = (en, largo, m, vol, { corte = 900, abre = 2.5, cae = 9, res = 0.5, ancho = 0, eco = 0 } = {}) => {
    const d = hz(m) / HZ, d2 = d * 1.006, n = Math.floor(largo), cola = Math.min(300, n >> 2), e1 = eco * paso; let f = 0.3, g = 0.7, a = 0, b = 0;
    for (let i = 0; i < n; i++) { const s = i / HZ; f += d; if (f >= 1) f -= 1; g += d2; if (g >= 1) g -= 1; let y = 2 * f - 1 - blep(f, d); if (ancho) y = (y + 2 * g - 1 - blep(g, d2)) * 0.6;
      const w = Math.min(0.9, 6.2832 * corte * (1 + abre * Math.exp(-s * cae)) / HZ); a += w * (y - a + res * (a - b)); b += w * (a - b); const v = b * vol * Math.min(1, i / 70, (n - i) / cola); S[(en + i) % L] += v; if (e1) { S[(en + i + e1) % L] += v * 0.38; S[(en + i + 2 * e1) % L] += v * 0.15; } } };
  const colchon = (en, largo, notas, vol) => { const fs = notas.flatMap(m => [hz(m) / HZ * 0.997, hz(m) / HZ * 1.004]), ph = fs.map((_, i) => i * 0.17); let a = 0, b = 0; for (let i = 0; i < largo; i++) { let y = 0; for (let k = 0; k < fs.length; k++) { ph[k] += fs[k]; if (ph[k] >= 1) ph[k] -= 1; y += 2 * ph[k] - 1; } const w = 6.2832 * (T.corte * 0.7 + 180 * Math.sin(i / largo * 3.1416)) / HZ; a += w * (y / 3 - a); b += w * (a - b); S[(en + i) % L] += b * vol * Math.min(1, i / 5000, (largo - i) / 5000); } };
  let sem = 11; const azar = () => (sem = sem * 16807 % 2147483647) / 1073741823 - 1;
  const bombo = en => { let f = 0; for (let i = 0; i < HZ * 0.2; i++) { const s = i / HZ; f += (44 + 150 * Math.exp(-s * 42)) / HZ; S[(en + i) % L] += Math.sin(f * 6.2832) * 0.5 * Math.exp(-s * 15); } };
  const palma = en => { let a = 0; for (let i = 0; i < HZ * 0.18; i++) { const s = i / HZ, r = azar(); a += (r - a) * 0.6; S[(en + i) % L] += (r - a) * 0.3 * Math.exp(-s * 24) * (s < 0.024 ? 0.4 + 0.6 * Math.exp(-(s % 0.008) * 400) : 1); } };
  const hat = (en, vol) => { let a = 0; for (let i = 0; i < HZ * 0.05; i++) { const r = azar(), y = r - a; a = r; S[(en + i) % L] += y * vol * Math.exp(-i / HZ * 85); } };
  /* Pitidos de datos: agudos muy breves, como un equipo leyendo */
  const datos = (en, n) => { for (let k = 0; k < n; k++) { const f = 1400 + 260 * Math.floor((azar() + 1) * 5), t = en + Math.floor(k * paso / 2); for (let i = 0; i < HZ * 0.03; i++) S[(t + i) % L] += (Math.sin(i * f * 6.2832 / HZ) > 0 ? 1 : -1) * 0.016 * Math.min(1, i / 40, (960 - i) / 200); } };
  const barrido = (en, largo) => { let a = 0; for (let i = 0; i < largo; i++) { const k = i / largo; a += (0.02 + 0.5 * k * k) * (azar() - a); S[(en + i) % L] += a * 0.13 * k * k * Math.min(1, (largo - i) / 400); } };
  const sirena = (en, largo) => { let f = 0; for (let i = 0; i < largo; i++) { f += (520 + 170 * Math.sin(i / largo * 12.566)) / HZ; S[(en + i) % L] += Math.sin(f * 6.2832) * 0.022 * Math.min(1, i / 3000, (largo - i) / 3000); } };
  const ac = T.acordes.split(' ');
  for (let c = 0; c < T.compases; c++) {
    const k = c % 8, en = c * 16 * paso, A = acorde(ac[k]), raiz = 33 + (A[0] - 9 + 12) % 12, tramo = c >> 3, calma = T.compases > 16 && tramo === 2 && k < 4, B = T.bajo[k % 2];   /* tramo 2: el ritmo se retira y vuelve */
    colchon(en, 16 * paso, A.map(x => 57 + (x - 9 + 12) % 12), T.pad * (calma ? 1.5 : 1)); if (T.sirena && k % 4 === 3) sirena(en, 16 * paso); if (k === 7) barrido(en + 8 * paso, 8 * paso); if (k % 2 === 1) datos(en + 12 * paso, 7);
    for (let s = 0; s < 16; s++) { const t = en + s * paso, b = B[s], p = T.arp[s];
      if (b !== '.' && !(calma && s % 4)) sierra(t, paso * (B[s + 1] === '.' ? 1.8 : 0.9), raiz + parseInt(b, 16), T.bajoV, { corte: T.corte * 0.55, abre: 3 + tramo * 0.5, cae: 14, res: 0.9 });
      if (p !== '.') sierra(t, paso * 0.85, 69 + (A[p % 3] - 9 + 12) % 12 + (p > 2 ? 12 : 0) - (tramo === 0 && T.compases > 16 ? 12 : 0), T.arpV, { corte: T.corte * 1.6, abre: 2, cae: 18, eco: 3 });
      if (T.bombo[s] === 'x' && !(calma && s)) bombo(t); if (T.palma[s] === 'x' && !calma && c > 1) palma(t); if (T.hat[s] === 'x' && (tramo || T.compases === 16 || k > 3)) hat(t, s % 4 === 2 ? 0.07 : 0.035); }
    if (T.voz && (tramo === 1 || tramo === 3)) { let p = 0; for (const x of T.voz[k].split(' ')) { const [n, l] = x.split(':'); sierra(en + p * paso, l * paso * 0.93, midi(n), 0.085, { corte: 1500, abre: 1, cae: 4, ancho: 1, eco: 3 }); p += Number(l); } }
    if (respiro) await respiro();
  }
  /* Mismo volumen percibido en los cuatro, sin saturar */
  let e = 0; for (let i = 0; i < L; i++) e += S[i] * S[i]; const g = 0.2 / Math.sqrt(e / L); for (let i = 0; i < L; i++) S[i] = Math.tanh(S[i] * g * 1.1) * 0.92;
  return S;
}
