// Física da pasta: volume conservado, maciez, mistura de corante, cordão, bola, lâmina. Só contas, sem three.
import { clamp, lerp, sm, rd, area, netArea, ccw, dec, enc, hull, box, simplifyTo, outline, densify } from './shapes.js';
import { PASTES } from '../data/catalog.js';
export const RHO = 1300;            // g por unidade³ (1 un = 10 cm; pasta ≈ 1,3 g/ml)
export const spec = y => PASTES[y] || PASTES.fondant;
export const ball = (r, y = 'fondant', cl = spec(y).color, o = {}) => ({ k: 't', y, cl, p: [[0, 0, 0]], r: [r], kn: 0.35, dr: 0, q: 0.7, ...o });
export const radiusFor = v => Math.cbrt(v * 0.75 / Math.PI);
export function volume(p) {
  if (p.k === 's') { const { o, h } = outline(p); return netArea(o, h) * p.th; }
  const n = p.p.length; let v = (p.r[0] ** 3 + p.r[n - 1] ** 3) * Math.PI * 2 / 3; for (let i = 1; i < n; i++) { const L = Math.hypot(...[0, 1, 2].map(k => p.p[i][k] - p.p[i - 1][k])), a = p.r[i - 1], b = p.r[i]; v += Math.PI * L * (a * a + a * b + b * b) / 3; }
  if (p.pl) v = n === 1 ? v * 0.5 ** p.pl.length : v - (p.r[0] ** 3 + p.r[n - 1] ** 3) * 1.05 * Math.min(2, p.pl.length) / 2;
  return Math.max(1e-5, v * (p.f ?? 1));
}
export const length = p => { let L = 0; for (let i = 1; i < p.p.length; i++) L += Math.hypot(...[0, 1, 2].map(k => p.p[i][k] - p.p[i - 1][k])); return L; };
export const isBall = p => p.k === 't' && p.p.length === 1 && (p.f ?? 1) > 0.85 && !p.pl;
export const isRaw = p => isBall(p) && !p.d && !p.tx && !p.pt && !p.dt;
export const soft = p => clamp(0.3 + 0.7 * (p.kn ?? 0.6)) * (1 - clamp(p.dr || 0) * 0.95);
// ---- cor: Kubelka-Munk simples por canal (azul + amarelo dá verde, como na bancada) ----
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(x => (x / 255) ** 2.2); }, toHex = a => '#' + a.map(x => Math.round(clamp(x) ** (1 / 2.2) * 255).toString(16).padStart(2, '0')).join('');
const ks = r => { r = clamp(r, 0.012, 0.985); return (1 - r) ** 2 / (2 * r); };
export function mixColor(a, b, k) { const A = hex(a), B = hex(b); return toHex(A.map((x, i) => { const m = lerp(ks(x), ks(B[i]), k); return 1 + m - Math.sqrt(m * m + 2 * m); })); }
// pinga corante: fica em veios até sovar
export function tint(p, gel, amt = 0.16) { const goal = mixColor(p.goal || p.cl, gel, amt / Math.max(0.35, Math.cbrt(volume(p) / 0.06))); p.goal = goal; p.mb = [mixColor(p.cl, gel, Math.min(0.75, amt * 3)), 1]; p.kn = Math.min(p.kn, 0.55); return p; }
// uma dobra e empurrão. Devolve true quando a massa fica pronta
export function knead(p, amt = 0.15) {
  const was = p.kn >= 0.85 && !p.mb; p.kn = Math.min(1, (p.kn || 0) + amt * (1 - 0.5 * (p.dr || 0))); if (p.dr) p.dr = Math.max(0, p.dr - amt * 0.25);
  if (p.mb) { p.mb[1] *= 0.68; p.cl = mixLin(p.cl, p.goal || p.cl, 0.38); if (p.mb[1] < 0.12) { p.cl = p.goal || p.cl; delete p.mb; delete p.goal; } else p.mb[1] = rd(p.mb[1]); }
  return !was && p.kn >= 0.85 && !p.mb;
}
const mixLin = (a, b, k) => { const A = hex(a), B = hex(b); return toHex(A.map((x, i) => lerp(x, B[i], k))); };
// amassa de volta em bola
export function crumple(p) { const v = volume(p); for (const k of ['o', 'c', 's', 'th', 'cu', 'cr', 'fr', 'te', 'w', 'fo', 'b', 'tw', 'tx', 'd', 'pt', 'dt', 'pl', 'f', 'm', 'pe', 'ro', 'a0', 'op', 'bo', 'bk', 'wv', 'et', 'gl', 'la', 'st']) delete p[k]; p.k = 't'; p.p = [[0, 0, 0]]; p.r = [rd(Math.max(0.05, radiusFor(v)), 1e4)]; p.kn = Math.min(p.kn ?? 0.6, 0.7); p.q = 0.7; return p; }
// ---- cordão: rolar sob a placa. ax = direção do eixo (local, no plano), at = posição da placa ao longo do eixo, w = meia largura ----
const N = 8;
export function toCord(p, ax) { if (p.p.length > 1) return; const v = volume(p), r = p.r[0] * 0.96, L = Math.max(0.01, (v - 4 / 3 * Math.PI * r ** 3) / (Math.PI * r * r)); p.p = Array.from({ length: N }, (_, i) => { const t = (i / (N - 1) - 0.5) * L; return [ax[0] * t, 0, ax[1] * t]; }); p.r = Array(N).fill(r); delete p.f; }
export const axisOf = p => { const a = p.p[0], b = p.p[p.p.length - 1], x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z); return l < 1e-4 ? [1, 0] : [x / l, z / l]; };
export function rollCord(p, at, w, amt) {
  const ax = axisOf(p), n = p.p.length, v0 = volume(p), s = p.p.map(q => q[0] * ax[0] + q[2] * ax[1]), g = s.map(x => Math.exp(-(((x - at) / w) ** 4))), k = amt * 0.85 * soft(p), tot = length(p); if (tot > 3) return;
  const seg = []; for (let i = 1; i < n; i++) { const e = (g[i] + g[i - 1]) / 2; seg.push([0, 1, 2].map(j => (p.p[i][j] - p.p[i - 1][j]) * (1 + e * k) + (j === 1 ? 0 : (j ? ax[1] : ax[0]) * e * k * p.r[i] * 0.12))); }
  for (let i = 0; i < n; i++) p.r[i] = Math.max(0.012, p.r[i] * (1 - g[i] * k * 0.5)); for (let i = 1; i < n; i++) p.p[i] = [0, 1, 2].map(j => p.p[i - 1][j] + seg[i - 1][j]);
  recenter(p); const c = Math.cbrt(v0 / volume(p)); for (let i = 0; i < n; i++) p.r[i] *= lerp(1, c, 0.98); fixVol(p, v0); if (p.d) delete p.d; if (p.tx) delete p.tx;
}
const fixVol = (p, v) => { for (let i = 0; i < 3; i++) { const c = Math.sqrt(v / volume(p)); if (Math.abs(c - 1) < 1e-3) break; p.r = p.r.map(r => r * c); } };
export function recenter(p) { const n = p.p.length, c = [0, 1, 2].map(j => p.p.reduce((s, q) => s + q[j], 0) / n); p.p = p.p.map(q => q.map((x, j) => x - c[j])); return c; }
// movimento circular: volta a ser bola
export function roundUp(p, amt) { const v = volume(p); if (p.p.length > 1) { const k = Math.exp(-amt * 1.4), m = radiusFor(v); p.p = p.p.map(q => q.map(x => x * k)); p.r = p.r.map(r => lerp(m * 0.98, r, k)); if (length(p) < m * 0.35) { p.p = [[0, 0, 0]]; p.r = [m]; } else fixVol(p, v); } if (p.f) { p.f = Math.min(1, p.f + amt * 0.5); if (p.f >= 0.99) delete p.f; if (p.p.length === 1) p.r = [Math.cbrt(v * 0.75 / Math.PI / (p.f ?? 1))]; } for (const k of ['d', 'tx', 'pl']) delete p[k]; }
export function flatten(p, amt) { const v = volume(p); p.f = Math.max(0.16, (p.f ?? 1) * (1 - amt * soft(p))); fixVol(p, v); return p.f; }
export const tidy = p => { if (p.p) { p.p = p.p.map(q => q.map(x => rd(x))); p.r = p.r.map(x => rd(x, 1e4)); } for (const k of ['f', 'th', 'cu', 'cr', 'fr', 'te', 'w', 'fo', 'tw', 'kn', 'dr', 'q', 's']) if (p[k] != null) p[k] = rd(p[k], k === 'th' ? 1e4 : 1000); if (p.b) p.b = p.b.map(x => rd(x)); return p; };
// ---- lâmina ----
export function toSheet(p, capsule) {
  const v = volume(p), pts = p.p.map(q => [q[0], -q[2]]), flat = p.f ?? 1; let o; const str = length(p), chord = Math.hypot(pts[pts.length - 1][0] - pts[0][0], pts[pts.length - 1][1] - pts[0][1]);
  if (pts.length > 1 && str > chord * 1.12 && capsule) o = capsule(pts, p.r)?.o;
  if (!o) { const c = []; pts.forEach((q, i) => { for (let a = 0; a < 28; a++) c.push([q[0] + Math.cos(a / 28 * 6.2832) * p.r[i], q[1] + Math.sin(a / 28 * 6.2832) * p.r[i]]); }); o = simplifyTo(hull(c), 44, 0.002); }
  const A = Math.abs(area(o)), R = Math.sqrt(A / Math.PI), lim = Math.max(0.1, 1.1 * R * flat), s = Math.sqrt(Math.max(1, v / A / lim)); o = o.map(q => q.map(x => x * s));
  for (const k of ['p', 'r', 'f', 'd', 'pl', 'dt', 'pt', 'tx']) delete p[k]; p.k = 's'; p.o = [enc(ccw(densify(o, R * 0.3)))]; p.th = v / Math.abs(area(dec(p.o[0]))); return p;
}
export const bake = p => { if (p.c) { const { o, h } = outline(p); p.o = [o, ...h].map(x => enc(x)); delete p.c; delete p.s; } return p; };
// passada do rolo. st guarda o contorno do início do traço e a transformação acumulada (sem perder precisão)
export function rollStart(p) { bake(p); return { base: p.o.map(dec), A: [1, 0, 0, 1], th0: p.th }; }
export function rollSheet(p, st, dir, amt, { maxR = 1.55 } = {}) {
  const S = spec(p.y), min = S.minTh * 0.8, b = box(dec(p.o[0])); let f = Math.exp(-amt * 0.62 * soft(p)); if (b.w > b.h * 1.18) dir = [0, 1]; else if (b.h > b.w * 1.18) dir = [1, 0]; /* a massa comprida abre para o lado: fica sempre perto do redondo, sem sair da tábua */ if (p.th * f < min) f = Math.min(1, min / p.th); if (f > 0.9999) return false; if (Math.max(b.w, b.h) / 2 / Math.sqrt(f) > maxR) { p.th *= f; return true; } /* do tamanho da tábua: só afina, a sobra é aparada */
  const a = f ** -0.78, c = f ** -0.22, [x, y] = dir, M = [a * x * x + c * y * y, (a - c) * x * y, (a - c) * x * y, a * y * y + c * x * x], A = st.A; st.A = [M[0] * A[0] + M[1] * A[2], M[0] * A[1] + M[1] * A[3], M[2] * A[0] + M[3] * A[2], M[2] * A[1] + M[3] * A[3]];
  p.th *= f; const T = st.A; p.o = st.base.map(l => enc(l.map(([u, v]) => [T[0] * u + T[1] * v, T[2] * u + T[3] * v]))); if (p.pt) delete p.pt; if (p.tx) delete p.tx; return true;
}
// volta elástica e rachadura de pasta mal sovada. Devolve a nota
export function rollEnd(p, st) {
  if (p.th > st.th0 * 0.98) return 0; const S = spec(p.y), crack = sm(0.62, 0.2, p.kn) + sm(0.3, 0.8, p.dr || 0); p.th *= 1 + 0.05 * S.elastic;
  if (crack > 0.05) { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, o = densify(dec(p.o[0]), 0.09); p.o[0] = enc(simplifyTo(o.map(([u, v], i) => { const k = 1 - crack * 0.09 * r() * (i % 3 ? 0.4 : 1.6); return [u * k, v * k]; }), 60)); }
  const ideal = S.minTh * 1.6, k = p.th / ideal, even = k < 1 ? sm(0.35, 0.8, k) : sm(5, 1.6, k); return clamp(0.25 + 0.75 * even - crack * 0.5);
}
export const ideal = y => spec(y).minTh * 1.6;
// ---- cordão: empurrar um ponto (curvas, espirais, letras) ----
export function push(p, at, d, w) { p.p = p.p.map(q => { const g = Math.exp(-(((q[0] - at[0]) ** 2 + (q[2] - at[2]) ** 2) / w / w)); return [q[0] + d[0] * g, q[1], q[2] + d[2] * g]; }); }
export function resample(p, n) { const L = length(p); if (L < 0.01) return; const P = [], R = []; let i = 1, acc = 0, seg = 0; const D = k => Math.hypot(...[0, 1, 2].map(j => p.p[k][j] - p.p[k - 1][j])); seg = D(1); for (let k = 0; k < n; k++) { const t = L * k / (n - 1); while (i < p.p.length - 1 && acc + seg < t) { acc += seg; i++; seg = D(i); } const f = clamp((t - acc) / (seg || 1)); P.push([0, 1, 2].map(j => lerp(p.p[i - 1][j], p.p[i][j], f))); R.push(lerp(p.r[i - 1], p.r[i], f)); } p.p = P; p.r = R; }
export function splitCord(p, k) { const n = p.p.length, a = structuredClone(p), b = structuredClone(p), i = clamp(Math.floor(k * (n - 1)), 0, n - 2), f = k * (n - 1) - i, m = [0, 1, 2].map(j => lerp(p.p[i][j], p.p[i + 1][j], f)), r = lerp(p.r[i], p.r[i + 1], f); a.p = [...p.p.slice(0, i + 1), m]; a.r = [...p.r.slice(0, i + 1), r]; b.p = [m, ...p.p.slice(i + 1)]; b.r = [r, ...p.r.slice(i + 1)]; return [a, b]; }
// pinceladas: junta as próximas, limita a quantidade
export function dab(p, q, r, color, a, max = 9) { p.pt ||= []; const o = p.pt.find(d => d[4] === color && Math.hypot(d[0] - q[0], d[1] - q[1], d[2] - q[2]) < d[3] * 0.55); if (o) { o[5] = rd(Math.min(0.95, o[5] + a * (1 - o[5]))); return; } if (p.pt.length >= max) { const w = p.pt.reduce((m, d, i) => d[5] < p.pt[m][5] ? i : m, 0); p.pt.splice(w, 1); } p.pt.push([...q.map(x => rd(x)), rd(r), color, rd(a)]); }
export function mark(p, q, R, D, max = 14) { p.d ||= []; const o = p.d.find(d => Math.sign(d[4]) === Math.sign(D) && Math.abs(d[3] - R) < 0.02 && Math.hypot(d[0] - q[0], d[1] - q[1], d[2] - q[2]) < R * 0.6); if (o) { o[4] = rd(clamp(o[4] + D * 0.5, -0.4, 0.25)); return; } if (p.d.length >= max) p.d.shift(); p.d.push([...q.map(x => rd(x)), rd(R), rd(D)]); }
