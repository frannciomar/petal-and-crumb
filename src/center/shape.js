// Contorno das fôrmas em coordenadas polares: ângulo a = atan2(x, z), raio = r * rho(shape, a). Sem WebGL.
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));
export const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let heart = null;
function heartRho(a) {
  if (!heart) { const n = 720, m = 180, best = new Float32Array(m).fill(0); for (let i = 0; i < n * 4; i++) { const t = i / (n * 4) * TAU, x = Math.sin(t) ** 3 * 16 / 15.2, y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 1.5) / 15.2, b = Math.atan2(x, -y), k = Math.round((b + TAU) / TAU * m) % m; best[k] = Math.max(best[k], Math.hypot(x, y)); } for (let p = 0; p < 2; p++) { const c = best.slice(); for (let i = 0; i < m; i++) best[i] = (c[(i + m - 1) % m] + 2 * c[i] + c[(i + 1) % m]) / 4; } heart = best; }
  const n = heart.length, u = ((a / TAU) % 1 + 1) % 1 * n, i = Math.floor(u), f = u - i; return heart[i % n] * (1 - f) + heart[(i + 1) % n] * f;     // ponta virada para +z (jogador)
}
export function rho(shape, a) {
  if (shape === 'square') { const s = Math.abs(Math.sin(a)), c = Math.abs(Math.cos(a)); return Math.pow(s ** 12 + c ** 12, -1 / 12); }
  return shape === 'heart' ? heartRho(a) : 1;
}
const cache = new Map();
// { x, z, nx, nz, len } para n ângulos, raio 1. len = perímetro / 2π (para converter ângulo em distância)
export function outline(shape, n) {
  const key = shape + n; if (cache.has(key)) return cache.get(key); const o = { n, x: new Float32Array(n), z: new Float32Array(n), nx: new Float32Array(n), nz: new Float32Array(n), len: 1 };
  for (let i = 0; i < n; i++) { const a = i / n * TAU, r = rho(shape, a); o.x[i] = Math.sin(a) * r; o.z[i] = Math.cos(a) * r; }
  let L = 0; for (let i = 0; i < n; i++) { const p = (i + n - 1) % n, q = (i + 1) % n, tx = o.x[q] - o.x[p], tz = o.z[q] - o.z[p], l = Math.hypot(tx, tz) || 1; o.nx[i] = -tz / l; o.nz[i] = tx / l; if (o.nx[i] * o.x[i] + o.nz[i] * o.z[i] < 0) { o.nx[i] *= -1; o.nz[i] *= -1; } L += Math.hypot(o.x[q] - o.x[i], o.z[q] - o.z[i]); }
  o.len = L / TAU; cache.set(key, o); return o;
}
// fração do raio (0 centro .. 1 borda) de um ponto local da camada
export const radial = (shape, r, x, z) => Math.hypot(x, z) / Math.max(1e-6, r * rho(shape, Math.atan2(x, z)));
// altura relativa do topo para a forma (o domo de silicone é arredondado)
export const topY = (shape, f) => shape === 'dome' ? Math.max(0.06, Math.sqrt(Math.max(0, 1 - f * f))) : 1;
export const sideTop = shape => shape === 'dome' ? 0.06 : 1;
// quanto o domo do forno passa da borda (igual ao desenho da camada em ctx.build.layer)
export const domeOf = item => !item || item.leveled || item.shape === 'dome' ? 0 : clamp(item.crumb?.dome ?? 0.15) * 0.34 * Math.min(0.6, item.h ?? 0.45);
