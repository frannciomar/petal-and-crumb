import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const V = (x, y) => new THREE.Vector2(x, y);
// No Baixo todas as formas redondas saem com menos faces: é o que paga os detalhes novos.
let LOW = false; export const setDetail = low => { LOW = low; }; const q = (n, m) => LOW ? Math.max(Math.min(n, m), Math.round(n * 0.62)) : n;
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rbox = (w, h, d, r = 0.05, s = 2) => new RoundedBoxGeometry(w, h, d, LOW ? 1 : s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const cyl = (a, b, h, n = 24, open = false) => new THREE.CylinderGeometry(a, b, h, q(n, 6), 1, open), sph = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, q(a, 8), q(b, 6)), tor = (r, t, a = 10, b = 40, arc = Math.PI * 2) => new THREE.TorusGeometry(r, t, q(a, 4), q(b, 12), arc), cap = (r, l, a = 6, b = 20) => new THREE.CapsuleGeometry(r, l, q(a, 3), q(b, 10));
export const lathe = (p, n = 40) => new THREE.LatheGeometry(p.map(k => V(...k)), q(n, 14));
export const tube = (pts, r, seg = 24, n = 8, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), q(seg, 8), r, q(n, 4), closed);
// tampo ou placa de cantos redondos vista de cima (w em x, d em z), base em y = 0
export function slab(w, d, h, r = 0.2, b = 0.02) { const s = new THREE.Shape(), x = w / 2 - b, y = d / 2 - b; r = Math.min(r, x, y); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, h - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: LOW ? 1 : 2, curveSegments: q(8, 3) }); g.rotateX(-Math.PI / 2); g.translate(0, b, 0); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.3, u.getY(i) * 0.3); return g; }
// malha num pai, com sombra. o = { x, y, z, rx, ry, rz, s, cast, pick }
export function put(p, g, m, x = 0, y = 0, z = 0, o = {}) { const k = new THREE.Mesh(g, m); k.position.set(x, y, z); if (o.rx) k.rotation.x = o.rx; if (o.ry) k.rotation.y = o.ry; if (o.rz) k.rotation.z = o.rz; if (o.s) k.scale.set(...[].concat(o.s, o.s, o.s).slice(0, 3)); k.castShadow = o.cast !== false; k.receiveShadow = o.recv !== false; if (o.pick === false) k.raycast = () => {}; p.add(k); return k; }
const strip = (g, tint) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(tint && k === 'color')) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; };
// junta as malhas estáticas de um grupo que usam o mesmo material (menos desenhos). userData.keep fica de fora.
export function fuse(g) {
  g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), kill = [], m4 = new THREE.Matrix4();
  (function walk(o) { for (const c of o.children) { if (c.userData.keep) continue; if (c.isMesh && !c.isInstancedMesh && !Array.isArray(c.material) && c.material.visible !== false) { const k = c.material.uuid + c.castShadow; if (!by.has(k)) by.set(k, { m: c.material, cast: c.castShadow, gs: [] }); const geo = strip(c.geometry.clone(), c.material.vertexColors); geo.applyMatrix4(m4.multiplyMatrices(inv, c.matrixWorld)); if (m4.determinant() < 0) { const n = geo.attributes.position.count; for (const k in geo.attributes) { const t = geo.attributes[k], w = t.itemSize; for (let i = 0; i < n; i += 3) for (let j = 0; j < w; j++) { const x = t.array[(i + 1) * w + j]; t.array[(i + 1) * w + j] = t.array[(i + 2) * w + j]; t.array[(i + 2) * w + j] = x; } } } by.get(k).gs.push(geo); kill.push(c); } if (!c.isInstancedMesh) walk(c); } })(g);
  for (const c of kill) { c.geometry.dispose(); if (!c.children.length) c.removeFromParent(); else c.removeFromParent(); }
  for (const { m, cast, gs } of by.values()) { const k = new THREE.Mesh(gs.length > 1 ? mergeGeometries(gs) : gs[0], m); k.castShadow = cast; k.receiveShadow = true; g.add(k); } return g;
}
export function free(o, mats = true) { o.removeFromParent(); o.traverse(c => { if (c.isInstancedMesh) c.dispose(); c.geometry?.dispose(); if (mats && c.material) for (const m of [].concat(c.material)) if (!m.userData.shared) m.dispose(); }); }
// contorno unitário (raio 1) das formas de bolo; ang -> [x, z]
export function outline(shape, a) {
  const c = Math.cos(a), s = Math.sin(a);
  if (shape === 'square') { const p = 9, k = Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(s), p), -1 / p); return [c * k, s * k]; }
  if (shape === 'heart') { const t = a + Math.PI / 2, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); return [x / 15.2, -(y + 1.5) / 15.2]; }
  return [c, s];
}
// superfície por anéis sobre um contorno: rows = [[escala, y], ...]; fn(x, y, z, i, j) opcional desloca. uv planar no topo.
export function loft(shape, rows, n = 48, r = 1, { flip = false, fn, colors, uvk = 0.5, side = 0 } = {}) {
  const R = rows.length, P = new Float32Array(R * (n + 1) * 3), U = new Float32Array(R * (n + 1) * 2), C = colors ? new Float32Array(R * (n + 1) * 3) : null, ix = [], c = [1, 1, 1]; let k = 0;
  for (let j = 0; j < R; j++) for (let i = 0; i <= n; i++, k++) { const a = (i % n) / n * Math.PI * 2, [ox, oz] = outline(shape, a); let x = ox * rows[j][0] * r, y = rows[j][1], z = oz * rows[j][0] * r; if (fn) [x, y, z] = fn(x, y, z, i % n, j, a); P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; if (j < side) { U[k * 2] = i / n * 6 * r * uvk; U[k * 2 + 1] = y * uvk; } else { U[k * 2] = x * uvk; U[k * 2 + 1] = z * uvk; } if (C) { colors(c, x, y, z, j, a); C.set(c, k * 3); } }
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; flip ? ix.push(a, a + 1, b, b, a + 1, b + 1) : ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(ix); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j < R; j++) { const a = j * (n + 1), b = a + n, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); }
  g.userData.row = n * 6; return g;
}
