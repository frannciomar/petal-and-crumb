import * as THREE from 'three';
import { BATTERS } from '../data/catalog.js';
import { fbm, noise } from '../render/textures.js';
import { loft } from './geo.js';
import { clamp, lerp } from './chem.js';
// Bolo assado. ctx.build.layer(item): base em y = 0, borda em item.h, raio item.r. O domo passa da borda até ser nivelado.
export function createLayerBuilder(ctx) {
  const M = ctx.mats, sponge = new Map(); let crust = null; const c1 = new THREE.Color(), c2 = new THREE.Color(), hot = new THREE.Color();
  const getCrust = () => { if (!crust) { crust = M.crust({ color: '#ffffff', vertexColors: true, bumpScale: 2.4 }); crust.userData.shared = true; } return crust; };
  const getSponge = (color, dense) => { const d = Math.round(clamp(dense) * 4) / 4, k = color + d; if (!sponge.has(k)) { const m = M.sponge({ color, dense: d }); m.userData.shared = true; sponge.set(k, m); } return sponge.get(k); };
  function geometry(item, detail) {
    const cr = item.crumb || {}, n = detail || (ctx.settings.quality === 'low' ? 36 : 60), h = item.h ?? 0.45, r = item.r ?? 1, sh = item.shape || 'round', brown = clamp(cr.brown ?? 0.45), burnt = clamp(cr.burnt ?? 0), lev = !!item.leveled, dome = lev ? 0 : clamp(cr.dome ?? 0.15) * 0.34 * Math.min(0.6, h), sunk = lev ? 0 : clamp(item.sunk || 0) * h * 0.55, seed = (item.id || item.type || 'x').length * 7 + Math.round(h * 100);
    const full = sh === 'dome', b = Math.min(0.07, h * 0.3), rows = [[0.0, 0], [0.5, 0], [0.955, 0], [0.985, b * 0.45]]; let side;
    if (full) { side = 4; for (let i = 1; i <= 9; i++) { const t = i / 9 * Math.PI / 2; rows.push([Math.max(0.001, Math.cos(t)) * 0.985, b * 0.45 + Math.sin(t) * (h - b * 0.45)]); } }
    else { for (let i = 1; i <= 3; i++) rows.push([0.985 + 0.012 * Math.sin(i / 4 * 3.1), lerp(b * 0.45, h - b, i / 4)]); rows.push([0.985, h - b]); side = rows.length; if (lev) rows.push([0.985, h], [0.984, h]); else rows.push([0.965, h - b * 0.32], [0.925, h]); }
    const topRow = full ? rows.length : rows.length - 1, inner = sh === 'ring' ? 0.3 : 0.001, e = rows[rows.length - 1][0];
    if (!full) for (let i = 1; i <= 8; i++) { const k = lerp(e, inner, i / 8), u = sh === 'ring' ? Math.sin((k - inner) / (e - inner) * Math.PI) : 1 - (k / e) ** 2; rows.push([k, h + dome * u - sunk * Math.pow(clamp(u), 1.5)]); } if (sh === 'ring') rows.push([inner, h * 0.5], [inner, 0]);
    // cores: massa no pé, dourado no topo e nas bordas, manchas de Maillard
    c1.set(item.color || '#e8c585'); const base = c1.clone(), dark = c1.getHSL({}).l < 0.3, tan = new THREE.Color(dark ? '#3d2216' : '#bb8550'), deep = new THREE.Color(dark ? '#22110b' : '#744526'), black = new THREE.Color('#120a07');
    const wob = lev ? 0.004 : 0.012, g = loft(sh, rows, n, r, { flip: false, uvk: 0.55, side, fn(x, y, z, i, j, a) { if (j < 3) return [x, y, z]; const q = fbm(a / 6.2832, y * 0.4 + 0.3, 7, 3, seed) - 0.5, k = 1 + q * wob * 4; const top = j > topRow && !lev; return [x * k, y + (top ? (fbm(x * 0.24 + 0.5, z * 0.24 + 0.5, 5, 4, seed) - 0.5) * 0.05 * (0.4 + h) : 0), z * k]; },
      colors(o, x, y, z, j, a) { const top = j >= side, f = fbm(x * 0.3 + 0.5, z * 0.3 + 0.5 + y * 0.2, 6, 4, seed), rim = j === side || j === side + 1 ? 0.18 : 0; let k = brown * (top ? 1.15 : 0.95) + rim * brown + (f - 0.5) * 0.75 * (0.3 + brown); if (!top) k *= 0.72 + 0.42 * noise(a / 6.2832, y, 24, 3); k = clamp(k * 1.25); hot.copy(base).lerp(tan, clamp(k * 1.7)).lerp(deep, clamp((k - 0.52) * 1.9)).lerp(black, clamp(burnt * (0.75 + f * 0.6))); o[0] = hot.r; o[1] = hot.g; o[2] = hot.b; } });
    const all = g.index.count, cut = topRow * g.userData.row; g.clearGroups(); if (lev) { g.addGroup(0, Math.min(cut, all), 0); g.addGroup(cut, all - cut, 1); } else g.addGroup(0, all, 0); return g;
  }
  function build(item) {
    const o = new THREE.Group(), B = BATTERS[item.type], it = item.color ? item : { ...item, color: B?.color }, m = new THREE.Mesh(geometry(it), it.leveled ? [getCrust(), getSponge(it.color || '#e8c585', it.crumb?.dense ?? 0.3)] : [getCrust()]); m.castShadow = m.receiveShadow = true; o.add(m); o.name = 'layer'; return o;
  }
  ctx.events.on('quality', () => { });
  return { build, geometry, getCrust };
}
