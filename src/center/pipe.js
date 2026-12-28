import * as THREE from 'three';
import { TAU, clamp, mix, rho, hash } from './shape.js';
import { tierBase, tierHeight, tierRadius } from '../core/cake.js';
// Bicos: a seção do bico extrudada pelo caminho. Dedo parado cresce um pingo; dedo andando deixa um cordão.
export const TIPS = {
  round:      { size: 0.062, seg: 12, sec: p => 1, tall: 1.25, twist: 0 },
  star:       { shell: 0.3, size: 0.085, seg: 20, sec: p => 0.8 + 0.25 * Math.cos(p * 5), tall: 1.5, twist: 1.1 },
  closedstar: { shell: 0.24, size: 0.092, seg: 28, sec: p => 0.7 + 0.35 * Math.pow(0.5 + 0.5 * Math.cos(p * 7), 0.75), tall: 1.6, twist: 2.2 },
  petal:      { size: 0.13, seg: 12, sec: p => 1, flat: 0.24, stand: 0.75, ruffle: 0.35, tall: 0.6 },
  leaf:       { size: 0.115, seg: 12, sec: p => 1, flat: 0.3, taper: true, ridge: 0.35, tall: 0.5 },
  basket:     { size: 0.12, seg: 32, sec: p => 1 + (Math.sin(p) > 0 ? 0.16 * Math.cos(p * 10) : 0), flat: 0.34, tall: 0.45 },
  russian:    { size: 0.15, seg: 10, sec: p => 1, tall: 1.2, flower: true },
  grass:      { size: 0.11, seg: 6, sec: p => 1, tall: 1.7, strands: 13 }
};
const V = () => new THREE.Vector3(), c0 = V(), c1 = V(), T = V(), Nn = V(), B = V(), q = V(), tn = V();
// normal da superfície do bolo no ponto (lateral, topo ou tábua)
export function normalAt(cake, p, tier, out = V()) {
  const t = cake.tiers[tier]; if (!t || tier < 0) return out.set(0, 1, 0); const y0 = tierBase(cake, tier), H = tierHeight(t), R = tierRadius(t), a = Math.atan2(p[0], p[2]), d = Math.hypot(p[0], p[2]) / (R * rho(t.shape, a));
  if (p[1] < y0 + H - 0.03 && d > 0.9) { const e = 0.03, r = x => rho(t.shape, x), x1 = Math.sin(a + e) * r(a + e), z1 = Math.cos(a + e) * r(a + e), x0 = Math.sin(a - e) * r(a - e), z0 = Math.cos(a - e) * r(a - e); out.set(-(z1 - z0), 0, x1 - x0).normalize(); if (out.x * p[0] + out.z * p[2] < 0) out.negate(); return out; } return out.set(0, 1, 0);
}
export class Sink {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  get count() { return this.p.length / 3; }
  tri() { return this.i.length / 3; }
  // anéis de `seg` pontos; fecha com índices
  ring(seg, f, first) { const b = this.count; for (let k = 0; k <= seg; k++) f(k / seg * TAU, k); if (!first) for (let k = 0; k < seg; k++) { const a = b - seg - 1 + k, c = b + k; this.i.push(a, a + 1, c, a + 1, c + 1, c); } }
  add(x, y, z, nx, ny, nz, s) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(s, s, s); }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.count * 2), 2)); g.setIndex(this.i); return g; }
}
// cone retorcido: pitanga, gota, chama. prof(f) = raio relativo na altura f
function lathe(S, tip, base, up, side, r, h, prof, { twist = 0, rows = 9, seg = tip.seg, sec = tip.sec, lean = 0, ph = 0 } = {}) {
  B.crossVectors(up, side).normalize(); const bx = B.x, by = B.y, bz = B.z, sx = side.x, sy = side.y, sz = side.z, ux = up.x, uy = up.y, uz = up.z;
  for (let j = 0; j < rows; j++) { const f = j / (rows - 1), R = r * prof(f), df = (prof(Math.min(1, f + 0.04)) - prof(Math.max(0, f - 0.04))) * r / (h * 0.08), y = h * f, l = lean * f * f * h;
    S.ring(seg, p => { const s = sec(p), a = p + ph + twist * f, c = Math.cos(a), d = Math.sin(a), e = (sec(p + 0.08) - sec(p - 0.08)) / 0.16 / s, nc = c + d * e, nd = d - c * e, nl = Math.hypot(nc, nd, df) || 1, X = c * R * s + l, Z = d * R * s; S.add(base.x + sx * X + bx * Z + ux * y, base.y + sy * X + by * Z + uy * y, base.z + sz * X + bz * Z + uz * y, (sx * nc + bx * nd - ux * df) / nl, (sy * nc + by * nd - uy * df) / nl, (sz * nc + bz * nd - uz * df) / nl, clamp(tip.twist ? 0.42 + 0.58 * (s - 0.55) / 0.5 : 1) * (0.8 + 0.2 * f)); }, !j); }
}
const sideOf = (n, out) => Math.abs(n.y) > 0.9 ? out.set(1, 0, 0) : out.set(0, 1, 0).addScaledVector(n, -n.y).normalize();
const kissProf = soft => f => f < 0.12 ? 0.8 + f * 1.7 : Math.pow(Math.max(0, 1 - (f - 0.12) / 0.88), mix(0.78, 0.5, soft)) + 0.02;
// pétala fina em concha: base estreita, ponta redonda, borda que se abre
function petalSurf(S, o, up, out, W, L, open, curl, detail) {
  const nu = detail < 0.8 ? 4 : 6, nv = detail < 0.8 ? 4 : 6, sd = new THREE.Vector3().crossVectors(up, out).normalize(), G = [], at = (i, j) => G[Math.max(0, Math.min(nv, j))][Math.max(0, Math.min(nu, i))];
  for (let j = 0; j <= nv; j++) { const v = j / nv, row = []; for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, w = W * (0.22 + 0.78 * Math.sin(Math.min(1, v * 1.05) * Math.PI * 0.56)), l = L * v * (1 - 0.24 * u * u * v), th = open + curl * v * v, rise = l * Math.sin(th) + 0.32 * w * u * u + 0.035 * W * Math.sin(u * 7) * v; row.push(o.clone().addScaledVector(out, l * Math.cos(th) - 0.12 * w * u * u).addScaledVector(up, rise).addScaledVector(sd, u * w)); } G.push(row); }
  const b = S.count, a1 = V(), a2 = V(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const p = G[j][i]; a1.copy(at(i + 1, j)).sub(at(i - 1, j)); a2.copy(at(i, j + 1)).sub(at(i, j - 1)); a1.cross(a2).normalize(); if (a1.dot(up) < 0) a1.negate(); S.add(p.x, p.y, p.z, a1.x, a1.y, a1.z, 0.5 + 0.5 * Math.sqrt(j / nv)); }
  a1.crossVectors(at(1, 1).clone().sub(at(0, 0)), at(0, 1).clone().sub(at(0, 0))); const fl = a1.dot(up) < 0, c = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = b + j * c + i; if (fl) S.i.push(p, p + c, p + 1, p + 1, p + c, p + c + 1); else S.i.push(p, p + 1, p + c, p + 1, p + c + 1, p + c); }
}
function bloom(S, o, up, side, r, seed, rings, detail) { const e = V().crossVectors(up, side), out = V(), p = V(); for (const [k, d, W, L, op, cu] of rings) for (let i = 0; i < k; i++) { const a = (i + hash(seed + i * 3) * 0.14) / k * TAU + seed + op; out.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(e, Math.sin(a)).normalize(); p.copy(o).addScaledVector(out, d * r).addScaledVector(up, 0.02 * r); petalSurf(S, p, up, out, W * r, L * r, op, cu, detail); } }
function kiss(S, st, n, detail) {
  const tip = TIPS[st.nozzle] || TIPS.round, soft = st.soft || 0, m = st.press[st.press.length - 1] ?? 1, r = (st.size || tip.size) * m * 1.25, h = r * tip.tall * (1 - soft * 0.55); c0.set(...st.pts[0]); const s = V(), u = V().copy(n), seed = Math.floor(Math.abs(c0.x * 311 + c0.z * 733 + c0.y * 97) * 10); sideOf(n, s); const seg = Math.max(6, Math.round(tip.seg * (detail < 0.8 ? 0.7 : 1))), rows = detail < 0.8 ? 6 : 9;
  if (tip.strands) { for (let i = 0; i < tip.strands; i++) { const a = i * 2.4, d = Math.sqrt(i / tip.strands) * r * 0.75, p = c0.clone().addScaledVector(s, Math.cos(a) * d).addScaledVector(q.crossVectors(u, s), Math.sin(a) * d); const w = u.clone().addScaledVector(s, Math.cos(a) * 0.35 * hash(seed + i)).addScaledVector(q, Math.sin(a) * 0.35 * hash(seed + i + 5)).normalize(); sideOf(w, tn); lathe(S, tip, p, w, tn.clone(), r * 0.17, h * (0.7 + 0.5 * hash(seed + i * 3)), f => 1 - f * 0.55 - (f > 0.95 ? 0.4 : 0), { rows: 4, seg: 5, lean: 0.25 }); } return; }
  if (tip.flower) { bloom(S, c0, u, s, r, seed, [[5, 0.16, 0.44, 0.95, 0.72, -0.2], [4, 0.08, 0.34, 0.92, 1.1, 0.12], [3, 0.02, 0.2, 0.82, 1.35, 0.3]], detail); return; }
  if (tip.stand) { bloom(S, c0, u, s, r, seed, [[5, 0.1, 0.52, 1.0, 0.2, -0.15]], detail); lathe(S, TIPS.round, c0.clone().addScaledVector(u, r * 0.08), u, s, r * 0.2, r * 0.3, kissProf(0), { rows: 4, seg: 6 }); return; }
  if (tip.flat) { const f2 = Math.hypot(c0.x, c0.z); if (Math.abs(n.y) > 0.9 && f2 > 0.05) s.set(c0.x / f2, 0, c0.z / f2); const k0 = tip.taper ? 2.1 : 1.5, Q = [], w = []; for (let i = 0; i <= 10; i++) { const f = i / 10; Q.push(c0.clone().addScaledVector(s, r * (f * (k0 + 0.45) - 0.45)).addScaledVector(n, r * 0.5 * f * f * (tip.ruffle || tip.taper ? 1 : 0.2))); w.push(m * (tip.taper ? 0.75 + 0.5 * Math.sin(Math.min(1, f * 1.6) * Math.PI) : 1)); } ribbon(S, st, tip, Q, w, () => n, detail, true); return; }
  lathe(S, tip, c0, u, s, r, h, kissProf(soft), { twist: tip.twist, rows, seg, lean: 0.06, ph: hash(seed) * 6 });
}
function ribbon(S, st, tip, P, W, norm, detail, single) {
  const size = st.size || tip.size, n = P.length, seg = Math.max(6, Math.round(tip.seg * (detail < 0.8 ? 0.6 : 1))), soft = st.soft || 0; let len = 0, total = 0; for (let i = 1; i < n; i++) total += P[i].distanceTo(P[i - 1]);
  for (let i = 0; i < n; i++) {
    const p = P[i]; if (i) len += p.distanceTo(P[i - 1]); T.copy(P[Math.min(n - 1, i + 1)]).sub(P[Math.max(0, i - 1)]); if (T.lengthSq() < 1e-10) T.set(1, 0, 0); T.normalize(); Nn.copy(norm(i, p)); T.addScaledVector(Nn, -T.dot(Nn)).normalize(); B.crossVectors(Nn, T).normalize();
    const f = total ? len / total : 0, e0 = clamp(len / (size * 0.8) + 0.02), e1 = clamp((total - len) / (size * (tip.taper ? 2.6 : 0.95)) + (tip.taper ? 0 : 0.02)); let r = size * W[i] * Math.sqrt(1 - (1 - e0) ** 2) * (tip.taper ? e1 : Math.sqrt(Math.max(0, 1 - (1 - e1) ** 2))); if (tip.shell) { const u = len / (size * 2.1) % 1, sh = Math.sin(Math.PI * Math.pow(u, 0.62)); r *= 1 + tip.shell * (1 - soft) * (Math.sqrt(Math.max(0, sh)) - 0.62); } else if (!tip.flat) r *= 1 + 0.03 * Math.sin(len / size * 3.1); r = Math.max(r, 0.002);
    const tw = tip.twist ? len / size * 0.16 * tip.twist : 0, lift = r * (tip.flat ? tip.stand ? 0.8 : tip.flat * 1.1 : 0.72 * (1 - soft * 0.4)), wave = tip.ruffle || tip.taper ? Math.sin(len / size * (tip.taper ? 7 : 4.2)) : 0;
    S.ring(seg, a => { const s = tip.sec(a); let u, v, nu, nv; if (tip.flat) { let cu = Math.cos(a), cv = Math.sin(a); u = cu * r * s; v = cv * r * tip.flat * s; nu = cu * tip.flat; nv = cv; if (tip.stand) { const k = 0.5 + 0.5 * cu, an = tip.stand + wave * tip.ruffle * k; v = v * (1.2 - k * 0.75); const co = Math.cos(an), si = Math.sin(an), u2 = u * co - v * si, v2 = u * si + v * co, a2 = nu * co - nv * si; nv = nu * si + nv * co; u = u2; v = v2; nu = a2; } else if (tip.taper) { v += (Math.abs(cu) ** 1.5 * 0.35 - (1 - Math.abs(cu)) * 0.12) * r + wave * Math.abs(cu) * r * 0.16; nu -= Math.sign(cu) * 0.4 * (cv > 0 ? 1 : -1); } } else { const e = (tip.sec(a + 0.08) - tip.sec(a - 0.08)) / 0.16 / s, b = a + tw, cu = Math.cos(b), cv = Math.sin(b); u = cu * r * s; v = cv * r * s * (1 - soft * 0.35); nu = cu + cv * e; nv = cv - cu * e; }
      const l = Math.hypot(nu, nv) || 1, x = p.x + B.x * u + Nn.x * (v + lift), y = p.y + B.y * u + Nn.y * (v + lift), z = p.z + B.z * u + Nn.z * (v + lift); S.add(x, y, z, (B.x * nu + Nn.x * nv) / l, (B.y * nu + Nn.y * nv) / l, (B.z * nu + Nn.z * nv) / l, tip.flat ? !tip.taper && !tip.stand ? 0.55 + 0.45 * clamp((s - 0.84) / 0.32) : 0.78 + 0.22 * (tip.taper ? Math.abs(Math.cos(a)) : 0.5 + 0.5 * Math.cos(a)) : clamp(tip.twist ? 0.4 + 0.6 * (s - 0.55) / 0.5 : 0.84 + 0.16 * Math.sin(a))); }, !i);
  }
}
const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function strokeLength(st) { let l = 0; for (let i = 1; i < st.pts.length; i++) l += Math.hypot(st.pts[i][0] - st.pts[i - 1][0], st.pts[i][1] - st.pts[i - 1][1], st.pts[i][2] - st.pts[i - 1][2]); return l; }
export const isKiss = st => st.pts.length < 2 || strokeLength(st) < (st.size || 0.08) * 0.9;
export function addStroke(S, st, cake, detail = 1) {
  const tip = TIPS[st.nozzle] || TIPS.round; if (isKiss(st)) { kiss(S, st, normalAt(cake, st.pts[0], st.tier, V()), detail); return S; }
  const p = st.pts, n = p.length, size = st.size || tip.size, P = [], W = [], step = size * (tip.ruffle || tip.taper ? 0.24 : detail < 0.8 ? 0.62 : tip.shell ? 0.26 : 0.4);
  for (let i = 0; i < n - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n - 1, i + 2)], L = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), m = Math.max(1, Math.min(24, Math.ceil(L / step))); for (let k = 0; k < m; k++) { const t = k / m; P.push(V().set(cat(a[0], b[0], c[0], d[0], t), cat(a[1], b[1], c[1], d[1], t), cat(a[2], b[2], c[2], d[2], t))); W.push(mix(st.press[i] ?? 1, st.press[i + 1] ?? 1, t)); } } P.push(V().set(...p[n - 1])); W.push(st.press[n - 1] ?? 1);
  // passo regular pelo caminho, com anéis extras nas pontas para arredondar
  if (!tip.strands && !tip.flower) { const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + P[i].distanceTo(P[i - 1])); const tot = cum[cum.length - 1], at = [], ends = [0, 0.05, 0.2, 0.45].map(x => x * size), m = Math.max(2, Math.round(tot / step)); for (let i = 1; i < m; i++) { const l = i / m * tot; if (l > ends[3] * 1.3 && tot - l > ends[3] * 1.3) at.push(l); } const all = tot > size * 1.2 ? [...ends, ...at, ...ends.map(x => tot - x).reverse()] : [0, 0.08, 0.3, 0.7, 0.92, 1].map(x => x * tot), Q = [], R = []; let k = 0; for (const l of all) { while (k < cum.length - 2 && cum[k + 1] < l) k++; const f = clamp((l - cum[k]) / Math.max(1e-6, cum[k + 1] - cum[k])); Q.push(P[k].clone().lerp(P[k + 1], f)); R.push(mix(W[k], W[k + 1], f)); } P.length = W.length = 0; P.push(...Q); W.push(...R); }
  if (tip.strands) { const k = Math.min(60, Math.ceil(strokeLength(st) / (size * 1.1))); for (let i = 0; i <= k; i++) { const v = P[Math.round(i / k * (P.length - 1))]; kiss(S, { ...st, pts: [[v.x, v.y, v.z]], press: [0.9] }, normalAt(cake, [v.x, v.y, v.z], st.tier, V()), detail); } return S; }
  if (tip.flower) { const k = Math.min(40, Math.ceil(strokeLength(st) / (size * 2.1))); for (let i = 0; i <= k; i++) { const v = P[Math.round(i / k * (P.length - 1))]; kiss(S, { ...st, pts: [[v.x, v.y, v.z]], press: [0.9] }, normalAt(cake, [v.x, v.y, v.z], st.tier, V()), detail); } return S; }
  ribbon(S, st, tip, P, W, (i, v) => normalAt(cake, [v.x, v.y, v.z], st.tier, tn), detail); return S;
}
// menos pontos, mesma curva (Douglas-Peucker em 3D), no máximo `max`
export function simplify(pts, press, max = 58, eps = 0.004) {
  const n = pts.length; if (n < 3) return [pts, press]; let keep; for (; ; eps *= 1.6) { keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [[0, n - 1]]; while (st.length) { const [a, b] = st.pop(); let m = 0, mi = -1; const A = pts[a], Bp = pts[b], d = [Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]], L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; for (let i = a + 1; i < b; i++) { const P = pts[i], t = L ? clamp(((P[0] - A[0]) * d[0] + (P[1] - A[1]) * d[1] + (P[2] - A[2]) * d[2]) / L) : 0, e = Math.hypot(P[0] - A[0] - d[0] * t, P[1] - A[1] - d[1] * t, P[2] - A[2] - d[2] * t) + Math.abs(press[i] - mix(press[a], press[b], L ? t : 0)) * 0.012; if (e > m) { m = e; mi = i; } } if (m > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); } } if (keep.reduce((s, x) => s + x, 0) <= max) break; }
  const P = [], W = []; for (let i = 0; i < n; i++) if (keep[i]) { P.push(pts[i].map(x => +x.toFixed(3))); W.push(+press[i].toFixed(2)); } return [P, W];
}
