// Contornos 2D (u para a direita, v para a ponta), codificação compacta e contas de polígono. Sem DOM no topo.
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, k) => a + (b - a) * k;
export const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rd = (x, n = 1000) => Math.round(x * n) / n;
const PI = Math.PI;
// ---- polígonos ----
export const area = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };
export const netArea = (o, h = []) => Math.abs(area(o)) - h.reduce((s, x) => s + Math.abs(area(x)), 0);
export const ccw = p => area(p) < 0 ? p.slice().reverse() : p;
export const box = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { x0: a, y0: b, x1: c, y1: d, w: c - a, h: d - b }; };
export const centroid = p => { let x = 0, y = 0, s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const k = p[j][0] * p[i][1] - p[i][0] * p[j][1]; x += (p[j][0] + p[i][0]) * k; y += (p[j][1] + p[i][1]) * k; s += k; } return Math.abs(s) < 1e-9 ? [p[0][0], p[0][1]] : [x / 3 / s, y / 3 / s]; };
export const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
export function hull(pts) { const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = q => { const h = []; for (const v of q) { while (h.length > 1 && cr(h[h.length - 2], h[h.length - 1], v) <= 0) h.pop(); h.push(v); } h.pop(); return h; }; return [...half(p), ...half(p.reverse())]; }
// distância ao contorno e posição ao longo dele (0..1)
export function nearest(p, x, y) { let bd = 1e9, bs = 0, len = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L / L), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); if (d < bd) { bd = d; bs = len + t * L; } len += L; } return { d: bd, s: bs / len, len }; }
// Ramer-Douglas-Peucker para contorno fechado
export function simplify(p, tol) {
  if (p.length < 5) return p; let far = 0, fd = 0; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > fd) { fd = d; far = i; } }
  const run = q => { if (q.length < 3) return q; const a = q[0], b = q[q.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-9; let m = 0, k = 0; for (let i = 1; i < q.length - 1; i++) { const d = Math.abs((q[i][0] - a[0]) * dy - (q[i][1] - a[1]) * dx) / L; if (d > m) { m = d; k = i; } } return m > tol ? [...run(q.slice(0, k + 1)).slice(0, -1), ...run(q.slice(k))] : [a, b]; };
  return [...run(p.slice(0, far + 1)).slice(0, -1), ...run([...p.slice(far), p[0]]).slice(0, -1)];
}
export function simplifyTo(p, max, tol = 0.004) { let q = simplify(p, tol); for (let i = 0; q.length > max && i < 14; i++) { tol *= 1.35; q = simplify(p, tol); } return q; }
// divide lados longos, para a malha dobrar bem
export const densify = (p, step) => p.flatMap((a, i) => { const b = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: n }, (_, k) => [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); });
// ---- texto compacto: 4 letras por ponto, passo 1/480 ----
const B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', Bi = Object.fromEntries([...B].map((c, i) => [c, i]));
const num = (x, n) => { let s = ''; x = clamp(Math.round(x), 0, 64 ** n - 1); for (let i = 0; i < n; i++) { s = B[x % 64] + s; x = Math.floor(x / 64); } return s; }, val = (s, i, n) => { let x = 0; for (let k = 0; k < n; k++) x = x * 64 + (Bi[s[i + k]] || 0); return x; };
export const enc = p => p.map(([x, y]) => num(x * 480 + 2048, 2) + num(y * 480 + 2048, 2)).join('');
const memo = new Map();
export function dec(s) { let r = memo.get(s); if (!r) { r = []; for (let i = 0; i + 3 < s.length; i += 4) r.push([(val(s, i, 2) - 2048) / 480, (val(s, i + 2, 2) - 2048) / 480]); if (memo.size > 300) memo.clear(); memo.set(s, r); } return r; }
// posição + quaternion em 17 letras
export const encM = m => typeof m === 'string' ? m : num(m[0] * 8192 + 131072, 3) + num(m[1] * 8192 + 131072, 3) + num(m[2] * 8192 + 131072, 3) + [3, 4, 5, 6].map(i => num(m[i] * 2047 + 2048, 2)).join('');
export function decM(s) { if (!s) return [0, 0, 0, 0, 0, 0, 1]; if (typeof s !== 'string') return s; const q = [0, 1, 2, 3].map(i => (val(s, 9 + i * 2, 2) - 2048) / 2047), l = Math.hypot(...q) || 1; return [...[0, 1, 2].map(i => (val(s, i * 3, 3) - 131072) / 8192), ...q.map(x => x / l)]; }
// ---- cortadores ----
// pétala: base na origem, comprimento 1; meia largura A·t^p·(1-t)^q
const petal = (A, p, q, { notch = 0, n = 13, wave = 0 } = {}) => { const pk = p / (p + q), top = pk ** p * (1 - pk) ** q, side = []; for (let i = 0; i <= n; i++) { const t = (1 - Math.cos(PI * i / n)) / 2, w = A * t ** p * (1 - t) ** q / top * (1 + wave * Math.sin(t * 40)); side.push([Math.max(i ? 0 : 0.02, w), t]); }
  const f = ([u, v]) => [u, v - notch * Math.exp(-((u / (A * 0.42)) ** 2)) * v ** 6]; return [...side.slice(0, -1), ...side.slice(1).reverse().map(([u, v]) => [-u, v]), [-0.02, 0]].map(f); };
const radial = (f, n) => Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2 + PI / 2, r = f(a - PI / 2) / 2; return [Math.cos(a) * r, Math.sin(a) * r]; });
const flower = (n, inner, pw, per = 9) => radial(a => inner + (1 - inner) * Math.abs(Math.cos(a * n / 2)) ** pw, n * per);
// passa uma curva suave pelos pontos
const smooth = (p, k = 3) => p.flatMap((b, i) => { const n = p.length, a = p[(i - 1 + n) % n], c = p[(i + 1) % n], d = p[(i + 2) % n]; return Array.from({ length: k }, (_, j) => { const t = j / k; return [0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)); }); });
const rect = (w, h, s = 0.08) => densify([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], s);
const heart = Array.from({ length: 40 }, (_, i) => { const t = i / 40 * PI * 2; return [-0.5 * Math.sin(t) ** 3, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 33 + 0.06]; });
const star = n => Array.from({ length: n * 2 }, (_, i) => { const a = PI / 2 + i * PI / n, r = i % 2 ? 0.22 : 0.5; return [Math.cos(a) * r, Math.sin(a) * r]; });
const circ = (x, y, r, n = 10) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * PI * 2) * r, y + Math.sin(i / n * PI * 2) * r]);
const mirror = r => [...r, ...r.slice().reverse().map(([x, y]) => [-x, y])];
const arcUp = (x0, x1, y, h, n = 6) => Array.from({ length: n }, (_, i) => { const t = i / n; return [lerp(x0, x1, t), y + Math.sin(t * PI) * h]; });
const lace = (() => { const o = [], h = [], N = 7; for (let i = 0; i < N; i++) { const a = -0.5 + i / N, b = a + 1 / N, m = (a + b) / 2; o.push(...arcUp(a, b, -0.02, -0.07, 6)); h.push(circ(m, -0.035, 0.024, 8), circ(m, 0.035, 0.03, 8), circ(a + 0.01 + (i ? 0 : 0.02), 0.075, 0.013, 6)); } o.push([0.5, -0.02], ...densify([[0.5, 0.1], [-0.5, 0.1]], 0.08).slice(0, 13)); return { o, h }; })();
const wing = [[0.02, 0], [0.1, 0.16], [0.24, 0.42], [0.42, 0.68], [0.6, 0.8], [0.72, 0.78], [0.76, 0.64], [0.7, 0.46], [0.58, 0.3], [0.45, 0.2], [0.56, 0.1], [0.62, -0.04], [0.58, -0.2], [0.46, -0.32], [0.33, -0.34], [0.22, -0.26], [0.1, -0.12], [0.02, -0.03]];
const plaque = mirror([[0, -0.3], [0.2, -0.3], [0.34, -0.29], [0.37, -0.21], [0.43, -0.17], [0.49, -0.12], [0.5, 0], [0.49, 0.12], [0.43, 0.17], [0.37, 0.21], [0.34, 0.29], [0.2, 0.3], [0, 0.3]].filter(([x]) => x || true));
const cloud = [...arcUp(0.5, 0.3, -0.2, 0).slice(0, 1), [0.5, -0.06], [0.42, 0.06], [0.3, 0.09], [0.24, 0.22], [0.08, 0.28], [-0.09, 0.24], [-0.17, 0.13], [-0.32, 0.13], [-0.42, 0.04], [-0.42, -0.06], [-0.5, -0.12], [-0.47, -0.21], [-0.38, -0.24], [0, -0.24], [0.4, -0.24]];
const moon = [...Array.from({ length: 17 }, (_, i) => { const a = 0.9 + i / 16 * (2 * PI - 1.8); return [Math.cos(a) * 0.5, Math.sin(a) * 0.5]; }), ...Array.from({ length: 11 }, (_, i) => { const a = -(1.25 + i / 10 * (2 * PI - 2.5)); return [0.17 + Math.cos(a) * 0.4, Math.sin(a) * 0.4]; })];
const lip = [[0.05, 0], [0.12, 0.12], [0.34, 0.2], [0.44, 0.36], [0.36, 0.52], [0.18, 0.52], [0.24, 0.7], [0.36, 0.9], [0.2, 0.97], [0.05, 0.86]];
// k: petal (base na origem) | radial | shape. d: tamanho comum (unidades). ad: adorno que o libera. era: época mínima.
export const CUT = {
  rose:    { k: 'petal', p: petal(0.46, 0.62, 0.36, { n: 14 }), d: 0.5, ad: 'rose' },
  heartp:  { k: 'petal', p: petal(0.5, 0.7, 0.34, { notch: 0.16, n: 14 }), d: 0.46, ad: 'peony' },
  drop:    { k: 'petal', p: petal(0.33, 1.0, 0.4), d: 0.42, era: 0 },
  daisyp:  { k: 'petal', p: petal(0.16, 0.5, 0.26), d: 0.42, ad: 'daisy' },
  lily:    { k: 'petal', p: petal(0.265, 0.72, 0.8, { n: 16 }), d: 0.72, ad: 'lily' },
  tulip:   { k: 'petal', p: petal(0.5, 0.5, 0.56), d: 0.56, ad: 'tulip' },
  sepal:   { k: 'petal', p: petal(0.27, 0.62, 0.62), d: 0.5, ad: 'orchid' },
  orchidp: { k: 'petal', p: petal(0.58, 0.72, 0.42), d: 0.5, ad: 'orchid' },
  lip:     { k: 'petal', p: smooth([...lip, ...lip.slice().reverse().map(([x, y]) => [-x, y])], 2), d: 0.4, ad: 'orchid' },
  leaf:    { k: 'petal', p: petal(0.27, 0.72, 0.86, { n: 15 }), d: 0.5, era: 0, leaf: 1 },
  roseleaf:{ k: 'petal', p: petal(0.34, 0.6, 0.8, { n: 22, wave: 0.045 }), d: 0.46, ad: 'rose', leaf: 1 },
  wing:    { k: 'petal', p: smooth(wing), d: 0.62, ad: 'butterfly' },
  blossom: { k: 'radial', n: 5, p: flower(5, 0.36, 0.62), d: 0.3, ad: 'blossom' },
  four:    { k: 'radial', n: 4, p: flower(4, 0.3, 0.55), d: 0.27, ad: 'hydrangea' },
  daisy:   { k: 'radial', n: 12, p: flower(12, 0.26, 0.42, 8), d: 0.62, ad: 'daisy' },
  sun:     { k: 'radial', n: 16, p: flower(16, 0.42, 0.85, 7), d: 0.8, ad: 'sunflower' },
  calyx:   { k: 'radial', n: 5, p: flower(5, 0.2, 1.9, 8), d: 0.42, ad: 'rose', leaf: 1 },
  circle:  { k: 'shape', p: circ(0, 0, 0.5, 36), d: 0.5, era: 0 },
  square:  { k: 'shape', p: rect(0.8, 0.8, 0.12), d: 0.6, era: 0 },
  strip:   { k: 'shape', p: rect(1, 0.15, 0.05), d: 1.3, era: 0 },
  band:    { k: 'shape', p: rect(1, 0.27, 0.06), d: 0.95, ad: 'bow' },
  heart:   { k: 'shape', p: ccw(heart), d: 0.5, era: 1 },
  star:    { k: 'shape', p: star(5), d: 0.5, era: 1 },
  moon:    { k: 'shape', p: ccw(moon), d: 0.5, era: 4 },
  cloud:   { k: 'shape', p: ccw(smooth(cloud)), d: 0.6, era: 5 },
  plaque:  { k: 'shape', p: ccw(plaque), d: 1.1, ad: 'plaque' },
  lace:    { k: 'shape', p: ccw(lace.o), h: lace.h, d: 1.4, ad: 'lace' }
};
export const GLYPHS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'];
// letras: contorno da fonte, tirado de um canvas (módulo raster); preenchido em tempo de execução
let glyphOf = null; export const setGlyphs = f => { glyphOf = f; };
const FALL = { k: 'shape', p: rect(0.5, 0.8, 0.2), d: 0.5, glyph: 1 };
export function cut(id) { if (CUT[id]) return CUT[id]; if (id?.startsWith('L:') && glyphOf) { const g = glyphOf(id.slice(2)); if (g) return CUT[id] = { k: 'shape', p: g.o, h: g.h, d: 0.5, ad: 'letters', glyph: 1 }; } return FALL; }
for (const k in CUT) CUT[k].p = ccw(CUT[k].p);
// contorno real de uma peça laminada: { o, h, kind, size }
export function outline(part) {
  if (part.c) { const c = cut(part.c), s = part.s; return { o: c.p.map(([x, y]) => [x * s, y * s]), h: (c.h || []).map(h => h.map(([x, y]) => [x * s, y * s])), kind: c.k }; }
  const [o, ...h] = part.o; return { o: dec(o), h: h.map(dec), kind: 'free' };
}
