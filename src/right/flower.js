// Lei da flor: onde e como cada pétala se abre em volta do miolo. A peça guarda só ro:[ordem, total, raio do miolo]; a forma sai daqui.
// As pétalas são dobradas direto em coordenadas da flor (raio, altura, volta), em casca de cebola: a de fora nunca atravessa a de dentro.
import { clamp, lerp, sm } from './shapes.js';
const D = Math.PI / 180, GOLD = 2.39996;
// flor com poucas pétalas também abre: as últimas se deitam mais quanto maior a flor
const open = (i, n) => n < 2 ? 0 : (1 - Math.exp(-(n - 1) / 3.6)) * (i / (n - 1)) ** lerp(1, 1.45, clamp((n - 6) / 9));
// a: ângulos com a vertical na base, no meio e na ponta (graus); t: onde trocam; ed: borda enrolada para fora; fl: quanto a pétala é plana; fr: ondulado; ch: canaleta no meio; rb: raio da base
const LAWS = {
  rose: (i, n) => { const k = open(i, n), o = k ** 1.4; return { a: [lerp(24, 86, k ** 1.7), lerp(-14, 60, k), lerp(-2, 108, o)], t: [0.04, 0.36, 0.55, 1], rb: 0.8 + i * 0.045, ed: lerp(0.02, 0.17, k), fl: lerp(1, 1.5, k), fr: 0.12 * k, ch: 0, step: GOLD }; },
  heartp: (i, n) => { const k = open(i, n); return { a: [lerp(24, 88, k), lerp(4, 52, k), lerp(-14, 66, k)], t: [0.04, 0.34, 0.6, 1], rb: 0.72 + i * 0.022, ed: 0.03, fl: lerp(1.15, 1.6, k), fr: lerp(0.5, 0.3, k), ch: 0, step: GOLD }; },
  tulip: i => { const o = i % 6 > 2; return { a: [62, o ? 7 : 2, o ? -10 : -30], t: [0.03, 0.24, 0.5, 1], rb: o ? 0.95 : 0.7, ed: 0.0, fl: 1.06, fr: 0, ch: 0, at: Math.floor(i / 3) * Math.PI / 3, step: Math.PI * 2 / 3 }; },
  lily: i => { const o = i % 6 < 3; return { a: [16, o ? 44 : 38, o ? 142 : 128], t: [0.12, 0.46, 0.5, 1], rb: o ? 1.05 : 0.85, ed: 0, fl: 1.9, fr: 0.2, ch: -0.2, at: Math.floor(i / 3) * Math.PI / 3, step: Math.PI * 2 / 3 }; },
  daisyp: (i, n) => ({ a: [84, 74 - Math.floor(i / 13) * 9, 92], t: [0.05, 0.3, 0.5, 1], rb: 0.75, ed: 0, fl: 5, fr: 0, ch: 0.12, step: n > 10 ? Math.PI * 2 / 13 : GOLD, at: Math.floor(i / 13) * 0.24 })
};
LAWS.drop = i => ({ ...LAWS.daisyp(i, 0), fl: 2.4, a: [80, 58, 78], ch: 0 });
export const petalLaw = (c, i, n) => (LAWS[c] || LAWS.rose)(i, n);
export const inFlower = c => c in LAWS;
export const angleOf = (c, i, a0, n = 1) => { const L = petalLaw(c, i, n); return a0 + i * L.step + (L.at || 0); };
// orquídea: cinco lugares certos e o labelo. [peça, ângulo, abertura]
export const ORCHID = [['sepal', -90, 84], ['sepal', -215, 88], ['sepal', -325, 88], ['orchidp', -14, 78], ['orchidp', -166, 78], ['lip', 90, 52]];
const Mq = 28;
export function petalBend(part, b, size) {
  const [i, n, cr = 0.08] = part.ro, L = petalLaw(part.c, i, n), op = part.op || 0, H = b.y1 || 1, R = new Float32Array(Mq + 1), Y = new Float32Array(Mq + 1), A = new Float32Array(Mq + 1), cu = part.cu || 0, a = [L.a[0] + op * 0.4, L.a[1] + op - cu * 14, L.a[2] + op + (part.cr || 0) * 45 - cu * 8];
  let r = Math.max(0.012, cr * L.rb), y = 0; for (let k = 0; k <= Mq; k++) { const t = k / Mq, g = lerp(lerp(a[0], a[1], sm(L.t[0], L.t[1], t)), a[2], sm(L.t[2], L.t[3], t)) * D; A[k] = g; R[k] = r; Y[k] = y; r = Math.max(0.01, r + Math.sin(g) * H / Mq); y += Math.cos(g) * H / Mq; }
  // passo entre cascas: a borda de um lado entra e a do outro sai, sem encostar na vizinha
  const gap = clamp(0.4 * cr / Math.max(3, n), 0.002, 0.009), fr = (L.fr + (part.fr || 0) * 0.8) * size, hw = Math.max(0.02, b.w / 2), ph = i * 1.7;
  return (u, v, e, arc, len, out) => {
    const q = clamp(v / H) * Mq, k = Math.min(Mq - 1, Math.floor(q)), f = q - k, ang = lerp(A[k], A[k + 1], f), t = q / Mq; let rho = lerp(R[k], R[k + 1], f), h = lerp(Y[k], Y[k + 1], f); if (v < 0) h += v;
    const nr = Math.cos(ang), ny = -Math.sin(ang), Rw = Math.max(0.03, rho) * L.fl, th = clamp(u / Rw, -2.7, 2.7), x = u / hw;
    let o = gap * x * 0.45, z = e * e * e; if (L.ed) o += L.ed * size * sm(0.55, 1, e) * sm(0.45, 0.95, t) * (0.55 + 0.45 * Math.abs(x)); if (fr) o += fr * 0.085 * z * sm(0.25, 0.7, t) * (Math.sin(arc * Math.max(4, Math.round(len / (0.1 + size * 0.13))) * 6.2832 + ph) + 0.5 * Math.sin(arc * 41 + ph * 2)); if (L.ch) o += L.ch * Math.abs(u) * sm(0.05, 0.3, t); if (part.fo) o -= part.fo * Math.abs(u);
    if (part.d) for (const [p, , c, W, dd] of part.d) { const d2 = ((u - p) ** 2 + (v - c) ** 2) / W / W; if (d2 < 6) o += dd * Math.exp(-d2); }
    rho += nr * o; h += ny * o; const rr = Rw + nr * o; out[0] = rho - nr * o - Rw + rr * Math.cos(th); out[1] = h; out[2] = rr * Math.sin(th);
  };
}
// ---- laço de fita: 'l' = alça (volta fechada no nó), 't' = ponta solta. Direção +x; o nó fica na origem ----
export function bowBend(part, b) {
  const L = b.w, W = b.h, loop = part.bo === 'l', uc = (b.x0 + b.x1) / 2, vc = (b.y0 + b.y1) / 2, Ax = loop ? L * 0.455 : L * 0.94, H = L * 0.15;
  return (u, v, e, arc, len, out) => {
    const s = (v - vc) / (W / 2); let t = (u - uc) / (L / 2);
    if (loop) { const c = Math.cos(t * Math.PI / 2), nk = sm(0.42, 1, Math.abs(t)), wd = lerp(1.12, 0.36, nk), pl = Math.cos(s * 9.4) * 0.026 * nk * (1 - 0.55 * nk) + (1 - s * s) * 0.03 * (1 - nk) * Math.sign(t || 1); out[0] = Ax * c ** 0.86 - 0.01 * s * s; out[1] = H * (0.62 + Math.sin(t * Math.PI) * 0.86) * (1 - 0.36 * (1 - c)) - 0.02 * c + pl * (t > 0 ? 1 : -1); out[2] = s * W / 2 * wd; return; }
    t = (t + 1) / 2; const nk = 1 - sm(0, 0.5, t), cut = 0.13 * (1 - Math.abs(s)) * sm(0.8, 1, t); out[0] = Ax * (t - cut) ; out[2] = s * W / 2 * lerp(1.05, 0.34, nk) + 0.05 * L * Math.sin(t * 3.1); out[1] = H * 0.5 * (1 - sm(0, 0.45, t)) + 0.012 + L * 0.028 * (1 - Math.cos(t * 10.5)) * sm(0.05, 0.4, t) * (1 - t * 0.45) + Math.cos(s * 8) * 0.014 * nk;
  };
}
// lugares do laço: duas alças, duas pontas, depois alças menores por cima
export const bowPlace = i => i < 2 ? { bo: 'l', a: i * Math.PI, y: 0 } : i < 4 ? { bo: 't', a: i === 2 ? 1.02 : Math.PI - 1.02, y: -0.04 } : { bo: 'l', a: (i % 2 ? -1 : 1) * 0.62 + (i % 2 ? Math.PI : 0) + (i > 5 ? 0.6 : 0), y: 0.035 * (1 + ((i - 4) >> 1)), k: 0.8 };
