// Um só material e um só relevo (4×4 texturas) para tudo que é modelado: cada peça ou adorno sai em um desenho.
import * as THREE from 'three';
export const CELLS = ['smooth', 'petal', 'leaf', 'linen', 'quilt', 'dots', 'wood', 'lace', 'peel', 'crack', 'rope', 'pollen', 'rib', 'scales', 'knit', 'fur'];
export const cellOf = n => { const i = Math.max(0, CELLS.indexOf(n)); return [i % 4, i >> 2]; };
// texturas que o jogador aplica com as placas de relevo
export const MATS = ['petal', 'leaf', 'linen', 'quilt', 'dots', 'wood', 'lace', 'peel', 'pollen', 'rib', 'scales', 'knit', 'fur'];
let shared = null;
export function heights(X) {
  const { noise, fbm } = X, PI = Math.PI, fr = x => x - Math.floor(x), tri = x => Math.abs(fr(x) - 0.5) * 2, st = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, base = (u, v) => fbm(u, v, 6, 3, 3) * 0.12 + 0.44;
  return {
    smooth: base,
    petal: (u, v) => { const x = (u - 0.5) / (0.18 + v * 0.95), w = x + (noise(u, v, 5, 2) - 0.5) * 0.05; return 0.5 + (Math.sin(w * 95) * 0.5 + Math.sin(w * 47 + 1) * 0.5) * 0.17 * st(0, 0.15, v) * (1 - v * 0.3) + noise(u, v, 40, 4) * 0.05; },
    leaf: (u, v) => { const x = Math.abs(u - 0.5) * 2, mid = 1 - st(0.015, 0.06, x), s = (v - x * 0.42) * 8, vein = 1 - st(0.02, 0.2, tri(s + 0.5)), fine = noise(u, v, 34, 6); return 0.58 - mid * 0.42 - vein * 0.24 * (1 - x * 0.5) + fine * 0.08 + tri(s) * 0.1; },
    linen: (u, v) => 0.3 + 0.35 * Math.max(Math.abs(Math.sin(u * PI * 34)) * (Math.sin(v * PI * 34) > 0 ? 1 : 0.55), Math.abs(Math.sin(v * PI * 34)) * (Math.sin(u * PI * 34) > 0 ? 0.55 : 1)) + noise(u, v, 60, 2) * 0.1,
    quilt: (u, v) => { const a = tri((u + v) * 3), b = tri((u - v) * 3 + 9); const d = Math.min(1 - Math.abs(a), 1 - Math.abs(b)); const e = Math.min(a, b); return 0.2 + 0.65 * Math.sqrt(st(0, 1, e)) + d * 0.02; },
    dots: (u, v) => { const x = u * 9, j = Math.floor(v * 9), y = fr(v * 9) - 0.5, z = fr(x + (j % 2) * 0.5) - 0.5, d = Math.hypot(y, z); return 0.3 + 0.55 * Math.sqrt(Math.max(0, 1 - (d / 0.34) ** 2)); },
    wood: (u, v) => { const n = noise(u, v, 3, 5, 5); return 0.4 + 0.3 * Math.sin((u * 13 + n * 3.2) * PI) + noise(u, v, 60, 2, 5) * 0.2; },
    lace: (u, v) => { const x = fr(u * 5) - 0.5, y = fr(v * 5) - 0.5, d = Math.hypot(x, y), a = Math.atan2(y, x), f = 0.2 + 0.13 * Math.abs(Math.cos(a * 3)), ring = 1 - st(0.02, 0.05, Math.abs(d - 0.44)), pet = 1 - st(0.02, 0.045, Math.abs(d - f)), dot = 1 - st(0.05, 0.08, d); return 0.3 + 0.5 * Math.max(ring, pet, dot, (1 - st(0.02, 0.05, Math.min(Math.abs(Math.abs(x) - 0.5), Math.abs(Math.abs(y) - 0.5)))) * 0.8); },
    peel: (u, v) => { let d = 1; for (const [p, s] of [[17, 1], [23, 7]]) { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) d = Math.min(d, Math.hypot(x - i - a - 0.2 - 0.6 * noise((i + a) / p, (j + b) / p, p, s), y - j - b - 0.2 - 0.6 * noise((i + a) / p, (j + b) / p, p, s + 3))); } return 0.25 + 0.5 * st(0.05, 0.36, d); },
    crack: (u, v) => { const w = fbm(u, v, 4, 3, 9) * 0.5, a = Math.abs(noise(u + w, v - w, 6, 31) - 0.5), b = Math.abs(noise(u - w, v + w, 11, 17) - 0.5); return 0.15 + 0.5 * st(0, 0.05, a) + 0.2 * st(0, 0.06, b); },
    rope: (u, v) => 0.25 + 0.55 * Math.sqrt(Math.abs(Math.sin((u * 2 + v * 9) * PI))),
    pollen: (u, v) => { let h = 0; const p = 20, x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const d = Math.hypot(x - i - a - 0.25 - 0.5 * noise((i + a) / p, (j + b) / p, p, 5), y - j - b - 0.25 - 0.5 * noise((i + a) / p, (j + b) / p, p, 8)); h = Math.max(h, Math.sqrt(Math.max(0, 1 - (d / 0.6) ** 2))); } return 0.1 + 0.8 * h; },
    rib: (u, v) => 0.3 + 0.45 * Math.sqrt(Math.abs(Math.sin(u * 22 * PI))) * st(0, 0.06, Math.min(v, 1 - v)),
    scales: (u, v) => { let h = 0; for (let k = 0; k < 2; k++) { const j = Math.floor(v * 9) + k, x = fr(u * 8 + (j % 2) * 0.5) - 0.5, y = v * 9 - j + 1; const d = Math.hypot(x, y - 0.5) / 0.62; if (d < 1 && y > -0.2) { h = Math.max(h, 0.25 + 0.6 * (1 - y / 2)); break; } } return h; },
    knit: (u, v) => { const x = fr(u * 9) - 0.5, y = v * 11 + Math.abs(x) * 1.3; return 0.2 + 0.55 * Math.sqrt(Math.abs(Math.sin(y * PI))) * st(0, 0.12, 0.5 - Math.abs(x)) * st(0, 0.1, Math.abs(x)); },
    fur: (u, v) => { const n = noise(u, v, 5, 2); return 0.25 + 0.35 * noise(u + n * 0.1, v, 70, 3, 9) + 0.3 * noise(u - n * 0.08, v, 40, 6, 6); }
  };
}
export function bumpAtlas(X, size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), I = g.createImageData(size, size), H = heights(X), s = size / 4;
  CELLS.forEach((n, i) => { const f = H[n], cx = i % 4, cy = i >> 2; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const u = Math.min(1, Math.max(0, (x / s - 0.05) / 0.9)), v = Math.min(1, Math.max(0, 1 - (y / s - 0.05) / 0.9)), k = ((cy * s + y) * size + cx * s + x) * 4, h = f(u, v) * 255; I.data[k] = I.data[k + 1] = I.data[k + 2] = h; I.data[k + 3] = 255; } });
  g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
export function pasteMaterial(ctx) {
  if (shared) return shared;
  const low = ctx.settings.quality === 'low', m = ctx.mats.make({ color: '#ffffff', vertexColors: true, roughness: 0.55, metalness: 0, sheen: 0.35, sheenRoughness: 0.45, side: THREE.DoubleSide, bumpMap: bumpAtlas(ctx.mats.tex, low ? 512 : 1024), bumpScale: 1.5 }, { sss: 0.85, sssColor: '#ffb8a0' });
  const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { prev.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMat; varying vec3 vMat3;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat3 = aMat;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMat3;').replace('#include <normal_fragment_maps>', 'vec3 nSafe = normal;\n#include <normal_fragment_maps>\nif (!(dot(normal, normal) > 0.25)) normal = nSafe;').replace('sssK = uSss', 'sssK = uSss * vMat3.z').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vMat3.y;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vMat3.x;'); };
  m.customProgramCacheKey = () => 'c.paste'; m.userData.shared = true; return shared = m;
}
