// Prévia luminosa: mostra onde a ferramenta vai agir e onde a peça vai ficar. Um só desenho, só quando há algo na mão.
import * as THREE from 'three';
import { hull, densify } from './shapes.js';
export const TONE = { ok: '#16a34a', bad: '#dc2626', aim: '#f0a21c' };
const MAX = 7200, hulls = new WeakMap(), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), s = new THREE.Vector3(), eye = new THREE.Vector3(), c = new THREE.Color();
// contorno visto de cima de uma malha (ou de uma das peças dela), em coordenadas da própria malha
export function footprint(geo, part = -1) { let m = hulls.get(geo); if (!m) hulls.set(geo, m = new Map()); if (!m.has(part)) { const P = geo.attributes.position, R = geo.userData.ranges, i0 = part < 0 ? 0 : R[part], i1 = part < 0 ? P.count : R[part + 1] ?? P.count, l = []; let y0 = 1e9, y1 = -1e9; for (let i = i0; i < i1; i += Math.max(1, (i1 - i0) / 500 | 0)) { l.push([P.getX(i), P.getZ(i)]); y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); } m.set(part, { o: hull(l), y0, y1 }); } return m.get(part); }
export function createGhost(ctx, root) {
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 4), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); mesh.frustumCulled = false; mesh.renderOrder = 60; mesh.visible = false; mesh.raycast = () => {}; root.add(mesh); let n = 0;
  const vert = (p, al) => { if (n >= MAX) return; pos[n * 3] = p.x; pos[n * 3 + 1] = p.y; pos[n * 3 + 2] = p.z; col[n * 4] = c.r; col[n * 4 + 1] = c.g; col[n * 4 + 2] = c.b; col[n * 4 + 3] = al; n++; };
  const q = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const ribbon = (l, w, al, dash, closed) => { const m = l.length - (closed ? 0 : 1); for (let i = 0; i < m; i++) { if (dash && i % 4 > 1) continue; a.fromArray(l[i]); b.fromArray(l[(i + 1) % l.length]); d.subVectors(b, a); if (d.lengthSq() < 1e-9) continue; s.crossVectors(d, eye.copy(cam).sub(a)).normalize().multiplyScalar(w); d.normalize().multiplyScalar(w * 0.5); a.sub(d); b.add(d); q[0].copy(a).add(s); q[1].copy(a).sub(s); q[2].copy(b).add(s); q[3].copy(b).sub(s); for (const k of [0, 1, 2, 2, 1, 3]) vert(q[k], al); } };
  const cam = new THREE.Vector3(), api = {
    begin() { n = 0; root.worldToLocal(cam.copy(ctx.camera.position)); },
    // pts: [x, z] na altura y, ou [x, y, z]
    loop(pts, { y = 0, tone = 'ok', dash = false, fill = 0, closed = true, w = 0.017, a: al = 1, holes = [] } = {}) {
      if (pts.length < 2) return; const up = l => l.map(p => p.length > 2 ? p : [p[0], y, p[1]]); if (fill && closed && pts[0].length === 2) { c.set(TONE[tone]); const V = l => l.map(p => new THREE.Vector2(p[0], p[1])), all = up([...pts, ...holes.flat()]); for (const f of THREE.ShapeUtils.triangulateShape(V(pts), holes.map(V))) for (const k of f) if (all[k]) vert(a.fromArray(all[k]), fill); }
      for (const l0 of [pts, ...holes]) { const l = up(dash && closed && l0[0].length === 2 ? densify(l0, 0.045) : l0); c.set('#ffffff'); ribbon(l, w * 1.9, al * 0.85, dash, closed); c.set(TONE[tone]); ribbon(l, w, al, dash, closed); }
    },
    ring(x, y, z, r, o = {}, nor) { const l = []; if (nor) { a.set(Math.abs(nor.y) < 0.9 ? 0 : 1, Math.abs(nor.y) < 0.9 ? 1 : 0, 0); const t = new THREE.Vector3().crossVectors(nor, a).normalize(), k = new THREE.Vector3().crossVectors(nor, t); for (let i = 0; i < 28; i++) { const u = Math.cos(i / 28 * 6.2832) * r, v = Math.sin(i / 28 * 6.2832) * r; l.push([x + t.x * u + k.x * v + nor.x * 0.01, y + t.y * u + k.y * v + nor.y * 0.01, z + t.z * u + k.z * v + nor.z * 0.01]); } } else for (let i = 0; i < 40; i++) l.push([x + Math.cos(i / 40 * 6.2832) * r, y, z + Math.sin(i / 40 * 6.2832) * r]); api.loop(l, o); },
    // contorno de um trabalho (ou de uma peça dele)
    work(w, o = {}, part = -1) { if (w.dead) return; const f = footprint(w.mesh.geometry, part), m = w.mesh, y = m.position.y + (w.d.parts.length > 1 ? (f.y0 + f.y1) / 2 : f.y0 + 0.01), k = Math.cos(m.rotation.y), h = Math.sin(m.rotation.y); api.loop(f.o.map(([x, z]) => [m.position.x + x * k + z * h, m.position.z - x * h + z * k]), { ...o, y }); },
    end() { mesh.visible = n > 0; if (!n) return; g.setDrawRange(0, n); for (const [k, z] of [['position', 3], ['color', 4]]) { const t = g.attributes[k]; t.clearUpdateRanges(); t.addUpdateRange(0, n * z); t.needsUpdate = true; } },
    get count() { return n; }
  }; return api;
}
