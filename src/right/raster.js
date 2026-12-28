// Cortes: pinta o polígono num canvas e lê o contorno por marching squares com interpolação (preciso a uma fração de célula).
import { box, area, ccw, inside, simplifyTo, simplify } from './shapes.js';
let cv = null; const N = 200;
const ctx2 = () => { if (!cv) { cv = document.createElement('canvas'); cv.width = cv.height = N; } return cv.getContext('2d', { willReadFrequently: true }); };
export function trace(a, W, H) {
  const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : a[y * W + x], next = new Map(), pos = new Map();
  const V = (x, y, h) => { const k = (y * (W + 3) + x) * 2 + h; if (!pos.has(k)) { const p = at(x, y), q = h ? at(x + 1, y) : at(x, y + 1), t = (0.5 - p) / (q - p); pos.set(k, h ? [x + t, y] : [x, y + t]); } return k; };
  for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
    const c = (at(x, y) >= 0.5 ? 1 : 0) | (at(x + 1, y) >= 0.5 ? 2 : 0) | (at(x + 1, y + 1) >= 0.5 ? 4 : 0) | (at(x, y + 1) >= 0.5 ? 8 : 0); if (!c || c === 15) continue;
    const T = () => V(x, y, 1), R = () => V(x + 1, y, 0), B = () => V(x, y + 1, 1), L = () => V(x, y, 0), s = (p, q) => next.set(p, q);
    // interior à esquerda do caminho
    switch (c) { case 1: s(T(), L()); break; case 2: s(R(), T()); break; case 3: s(R(), L()); break; case 4: s(B(), R()); break; case 5: s(T(), L()); s(B(), R()); break; case 6: s(B(), T()); break; case 7: s(B(), L()); break; case 8: s(L(), B()); break; case 9: s(T(), B()); break; case 10: s(R(), T()); s(L(), B()); break; case 11: s(R(), B()); break; case 12: s(L(), R()); break; case 13: s(T(), R()); break; case 14: s(L(), T()); break; }
  }
  const loops = []; while (next.size) { const s = next.keys().next().value, l = []; let k = s; do { l.push(pos.get(k)); const n = next.get(k); next.delete(k); k = n; } while (k !== s && next.has(k)); if (l.length > 3) loops.push(l); } return loops;
}
// região = { o, h }. paint(g) recebe o canvas já em coordenadas do desenho. Devolve [{ o, h }]
export function carve(region, paint, { minA = 0.0025, max = 56, extra = null } = {}) {
  const b = box(extra ? [...region.o, ...extra] : region.o), g = ctx2(), S = (N - 8) / Math.max(b.w, b.h, 0.05), X = x => (x - b.x0) * S + 4, Y = y => (y - b.y0) * S + 4;
  const path = ps => { g.beginPath(); for (const p of ps) { p.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); g.closePath(); } };
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, N, N); g.fillStyle = g.strokeStyle = '#000'; path([region.o, ...region.h]); g.fill('evenodd'); paint?.(g, { X, Y, S, path });
  const d = g.getImageData(0, 0, N, N).data, a = new Float32Array(N * N); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255; g.globalCompositeOperation = 'source-over';
  const L = trace(a, N, N).map(l => l.map(([x, y]) => [(x - 4) / S + b.x0, (y - 4) / S + b.y0])), tol = 0.45 / S, big = L.map(l => ({ l, A: area(l) })).sort((p, q) => Math.abs(q.A) - Math.abs(p.A)), sgn = Math.sign(big[0]?.A || 1);
  const outs = big.filter(x => Math.sign(x.A) === sgn && Math.abs(x.A) > minA).map(x => ({ o: ccw(simplifyTo(x.l, max, tol)), h: [], raw: x.l }));
  for (const x of big) if (Math.sign(x.A) !== sgn && Math.abs(x.A) > minA * 0.15) { const w = outs.filter(o => inside(o.raw, ...x.l[0])).pop(); w?.h.push(ccw(simplify(x.l, tol * 1.5))); }
  return outs.map(({ o, h }) => ({ o, h })).filter(r => r.o.length > 2);
}
export const minus = (r, shape, holes = []) => carve(r, (g, t) => { g.globalCompositeOperation = 'destination-out'; t.path([shape, ...holes]); g.fill('evenodd'); });
export const meet = (r, shape, holes = []) => carve(r, (g, t) => { g.globalCompositeOperation = 'destination-in'; t.path([shape, ...holes]); g.fill('evenodd'); });
export const slice = (r, line) => carve(r, (g, t) => { g.globalCompositeOperation = 'destination-out'; g.lineWidth = 1.7; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); line.forEach(([x, y], i) => i ? g.lineTo(t.X(x), t.Y(y)) : g.moveTo(t.X(x), t.Y(y))); g.stroke(); });
// união de círculos ligados (sombra de um cordão curvo)
export function capsuleOutline(pts, r) { const m = Math.max(...r), b = box(pts), e = [[b.x0 - m, b.y0 - m], [b.x1 + m, b.y1 + m]], R = carve({ o: [e[0], [e[0][0] + 1e-3, e[0][1]], e[0]], h: [] }, (g, t) => { g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < pts.length; i++) { g.beginPath(); g.arc(t.X(pts[i][0]), t.Y(pts[i][1]), r[i] * t.S, 0, 7); g.fill(); if (i) { g.lineWidth = (r[i] + r[i - 1]) * t.S; g.beginPath(); g.moveTo(t.X(pts[i - 1][0]), t.Y(pts[i - 1][1])); g.lineTo(t.X(pts[i][0]), t.Y(pts[i][1])); g.stroke(); } } }, { extra: e }); return R[0]; }
export function glyph(ch) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; g.font = "bold 118px Georgia, 'Times New Roman', serif"; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(ch, 64, 106);
  const d = g.getImageData(0, 0, 128, 128).data, a = new Float32Array(16384); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255;
  const L = trace(a, 128, 128).map(l => l.map(([x, y]) => [(x - 64) / 90, (64 - y) / 90])).sort((p, q) => Math.abs(area(q)) - Math.abs(area(p))); if (!L.length) return null;
  const s = Math.sign(area(L[0])); return { o: ccw(simplify(L[0], 0.006)), h: L.slice(1).filter(l => Math.sign(area(l)) !== s).map(l => ccw(simplify(l, 0.006))) };
}
