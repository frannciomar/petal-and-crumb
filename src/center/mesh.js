import * as THREE from 'three';
import { NA, NS, NT, NR } from './field.js';
import { outline, TAU, hash, clamp, smooth } from './shape.js';
// Pele de creme de um andar, costurada do campo de alturas. update() refaz só esta malha.
const W = NA + 1, ROWS = 1 + NS + 1 + NT;      // saia no pé, lateral, quina, topo
export function gridIndex(cols, rows, flip = false) { const id = new (cols * rows > 65535 ? Uint32Array : Uint16Array)((cols - 1) * (rows - 1) * 6); let k = 0; for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i, b = a + 1, c = a + cols, d = c + 1; id.set(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c], k); k += 6; } return id; }
// normais por diferença entre vizinhos da grade (coluna fecha em volta)
export function gridNormals(P, Nn, cols, rows) {
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const l = j * cols + (i ? i - 1 : cols - 2), r = j * cols + (i < cols - 1 ? i + 1 : 1); let u = j < rows - 1 ? (j + 1) * cols + i : j * cols + i, d = j ? (j - 1) * cols + i : j * cols + i; const ax = P[r * 3] - P[l * 3], ay = P[r * 3 + 1] - P[l * 3 + 1], az = P[r * 3 + 2] - P[l * 3 + 2], bx = P[u * 3] - P[d * 3], by = P[u * 3 + 1] - P[d * 3 + 1], bz = P[u * 3 + 2] - P[d * 3 + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const L = Math.hypot(x, y, z), k = (j * cols + i) * 3; if (L < 1e-9) { Nn[k] = 0; Nn[k + 1] = 1; Nn[k + 2] = 0; } else { Nn[k] = x / L; Nn[k + 1] = y / L; Nn[k + 2] = z / L; } }
}
let IDX = null, UV = null;
export function createSkin(field, material, { crumbs = 0, bump = null } = {}) {
  const n = W * ROWS, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), fx = new Float32Array(n * 4), g = new THREE.BufferGeometry(), at = (k, a, s) => { const b = new THREE.BufferAttribute(a, s); g.setAttribute(k, b); return b; };
  if (!IDX) { IDX = gridIndex(W, ROWS); UV = new Float32Array(n * 2); for (let j = 0; j < ROWS; j++) for (let i = 0; i < W; i++) { UV[(j * W + i) * 2] = i / NA * 4; UV[(j * W + i) * 2 + 1] = j / ROWS * 3; } }
  const A = [at('position', pos, 3), at('normal', nor, 3), at('color', col, 3), at('aFx', fx, 4)]; g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); g.setIndex(new THREE.BufferAttribute(IDX, 1)); const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.name = 'skin'; m.raycast = () => {};
  const s = { mesh: m, crumbs, wet: 0, bump, above: 0, off: [0, 0],
    update() {
      const f = field, o = f.o, r = f.r, hs = f.hs, h = f.h, fold = f.sh === 'heart'; let lin = null, ox = 0;
      const put = (row, i, x, y, z, src) => { if (fold) x = ox < -1e-4 ? Math.min(0, x) : ox > 1e-4 ? Math.max(0, x) : 0; const v = row * W + i, ao = (row <= NS ? 1 - 0.2 * Math.exp(-y / 0.05) : 1) * (s.above && row > NS + 1 ? 1 - 0.45 * Math.exp(-Math.max(0, Math.hypot(x, z) - s.above) / 0.1) : 1); pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; fx[v * 4] = f.comb[src]; fx[v * 4 + 1] = f.rough[src]; fx[v * 4 + 2] = s.crumbs; fx[v * 4 + 3] = s.wet; for (let c = 0; c < 3; c++) { const q = f.col[src * 3 + c]; col[v * 3 + c] = (q <= 0.04045 ? q / 12.92 : Math.pow((q + 0.055) / 1.055, 2.4)) * Math.pow(ao, 0.9 + c * 0.12); } };
      const lift = t => t >= 0.012 ? t : -0.045 + t / 0.012 * 0.057;
      for (let i = 0; i < W; i++) { const a = i % NA; ox = o.x[a] * r; const oz = o.z[a] * r, nx = o.nx[a], nz = o.nz[a];
        for (let j = 0; j < NS; j++) { const q = j * NA + a, b = s.bump ? s.bump(j, a) : 0, t = lift(h[q]) + (h[q] > 0.012 ? b : 0), y = hs * j / (NS - 1); if (!j) put(0, i, ox + nx * (t + 0.004), 0, oz + nz * (t + 0.004), q); put(1 + j, i, ox + nx * t, j ? y : 0.004, oz + nz * t, q); }
        const e = NS * NA + a, l = (NS - 1) * NA + a, ts = lift(h[l]) + (s.bump && h[l] > 0.012 ? s.bump(NS - 1, a) : 0), tt = lift(h[e]), both = h[l] > 0.012 && h[e] > 0.012; put(1 + NS, i, ox + nx * ts * (both ? 0.86 : 0.4), hs + tt * (both ? 0.86 : 0.4), oz + nz * ts * (both ? 0.86 : 0.4), e);
        for (let k = 0; k < NT; k++) { const q = (NS + k) * NA + a, F = 1 - k / (NT - 1); let t = h[q]; if (k === NT - 1) { if (lin == null) { lin = 0; for (let c = 0; c < NA; c++) lin += h[q - a + c]; lin /= NA; } t = lin; } const ff = k ? F : 1 - (h[l] > 0.012 ? 0 : 0.012); put(2 + NS + k, i, ox * ff, f.yTop(F) + lift(t), oz * ff, q); } }
      gridNormals(pos, nor, W, ROWS); A.forEach(a => { a.needsUpdate = true; }); g.computeBoundingSphere(); g.boundingBox = null; f.dirty = false; return s;
    }, dispose() { g.dispose(); m.removeFromParent(); } };
  s.update(); return s;
}
// faixa de recheio entre duas camadas: estufa para fora com o peso de cima
export function fillBand(shape, r, th, even = 0.9, seed = 1, squeeze = 0.6) {
  const n = 72, rows = 6, o = outline(shape, n), pos = new Float32Array((n + 1) * rows * 3), nor = new Float32Array(pos.length), col = new Float32Array(pos.length).fill(1), g = new THREE.BufferGeometry();
  for (let i = 0; i <= n; i++) { const a = i % n, w = Math.sin(a / n * TAU * 4 + seed) * 0.5 + Math.sin(a / n * TAU * 9 + seed * 3) * 0.35 + Math.sin(a / n * TAU * 17 + seed * 5) * 0.2, b = th * (0.12 + 0.35 * squeeze) * (1 + w * (0.5 + (1 - even) * 1.8)); for (let j = 0; j < rows; j++) { const f = j / (rows - 1), k = (j * (n + 1) + i) * 3, d = -0.02 + (b + 0.012) * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)), sag = -Math.max(0, w) * (1 - even) * 0.03 * (f < 0.5 ? 1 : 0); pos[k] = o.x[a] * r + o.nx[a] * d; pos[k + 1] = th * f + sag; pos[k + 2] = o.z[a] * r + o.nz[a] * d; const s = 0.72 + 0.28 * Math.sin(f * Math.PI); col[k] = col[k + 1] = col[k + 2] = s; } }
  gridNormals(pos, nor, n + 1, rows); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((n + 1) * rows * 2), 2)); g.setIndex(new THREE.BufferAttribute(gridIndex(n + 1, rows), 1)); return g;
}
// prisma invisível para o toque
export function prism(shape, r, h, n = 40) { const o = outline(shape, n), p = [0, h, 0], id = []; for (let i = 0; i < n; i++) p.push(o.x[i] * r, 0, o.z[i] * r, o.x[i] * r, h * (shape === 'dome' ? 0.6 : 1), o.z[i] * r); for (let i = 0; i < n; i++) { const a = 1 + i * 2, b = 1 + (i + 1) % n * 2; id.push(a, b, a + 1, b, b + 1, a + 1, 0, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); g.computeVertexNormals(); return g; }
export { clamp, smooth, hash };
