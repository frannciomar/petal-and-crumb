import * as THREE from 'three';
import { fieldOf, Field, NA, NS } from './field.js';
import { createSkin, fillBand, prism, gridIndex, gridNormals } from './mesh.js';
import { Glaze, createGlazeSkin } from './glaze.js';
import { Sink, addStroke } from './pipe.js';
import { buildSprinkles } from './sprinkle.js';
import { outline, clamp, topY, TAU, wrapPi } from './shape.js';
import { tierBase, tierHeight, tierRadius } from '../core/cake.js';
// Do JSON do bolo para malhas. O mesmo construtor serve à bancada (vivo) e ao livro/álbum (ctx.build.cake).
export const layersHeight = t => t.layers.reduce((s, l, i) => s + l.h + (i < t.layers.length - 1 ? l.fill?.th || 0 : 0), 0);
export const detailOf = ctx => ({ low: 0.6, medium: 0.85, high: 1 }[ctx.settings.quality] || 1);
export const boardR = c => Math.min(1.66, Math.max(c.board?.r || 1.5, (c.tiers[0] ? tierRadius(c.tiers[0]) : 0) + 0.16));
const WA = 48, WR = 8;
export function wetSkin(ctx, mats, t, l, y) {
  const o = outline(t.shape, WA), cols = WA + 1, n = cols * WR, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 4), g = new THREE.BufferGeometry(), wet = new Float32Array(WA * WR).fill(l.soak || 0);
  for (let j = 0; j < WR; j++) for (let i = 0; i < cols; i++) { const f = 0.985 * (1 - j / (WR - 1)), k = (j * cols + i) * 3, a = i % WA; pos[k] = o.x[a] * t.r * f; pos[k + 1] = 0; pos[k + 2] = o.z[a] * t.r * f; nor[k + 1] = 1; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); const C = new THREE.BufferAttribute(col, 4); g.setAttribute('color', C); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(new THREE.BufferAttribute(gridIndex(cols, WR), 1));
  const m = new THREE.Mesh(g, mats.get('wet', () => ctx.mats.make({ color: '#6b3a10', roughness: 0.16, transparent: true, vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); m.position.y = y + 0.006; m.receiveShadow = true; m.raycast = () => {}; m.renderOrder = 1;
  const s = { mesh: m, wet, update() { for (let j = 0; j < WR; j++) for (let i = 0; i < cols; i++) { const k = (j * cols + i) * 4; col[k] = col[k + 1] = col[k + 2] = 1; col[k + 3] = clamp(wet[j * WA + i % WA]) * 0.5; } C.needsUpdate = true; }, dab(x, z, R, q) { let got = 0; for (let j = 0; j < WR; j++) for (let i = 0; i < WA; i++) { const k = (j * cols + i) * 3, d = Math.hypot(pos[k] - x, pos[k + 2] - z); if (d < R) { const v = j * WA + i, w = (1 - d / R) * q; wet[v] = Math.min(1.2, wet[v] + w); got += w; } } s.update(); return got; }, mean() { let a = 0, w = 0, e = 0; for (let j = 0; j < WR; j++) { const f = Math.max(0.1, 1 - j / (WR - 1)); for (let i = 0; i < WA; i++) { a += wet[j * WA + i] * f; w += f; } } a /= w; for (let j = 0; j < WR - 1; j++) for (let i = 0; i < WA; i++) e += Math.abs(wet[j * WA + i] - a); return { mean: a, even: clamp(1 - e / (WA * (WR - 1)) / Math.max(0.08, a)) }; } };
  s.update(); return s;
}
export function createView(ctx, mats, cake, { live = false, board = true } = {}) {
  const root = new THREE.Group(), tiers = [], own = new Set(); root.name = 'cake'; const keep = g => { own.add(g); return g; };
  const mesh = (g, m, p, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; o.castShadow = o.receiveShadow = true; o.raycast = () => {}; p.add(o); return o; };
  const V = { root, tiers, piped: new Map(), sprinkles: [], adorns: [], proxies: [], pipeG: new THREE.Group(), sprG: new THREE.Group(), adoG: new THREE.Group(),
    clear() { tiers.forEach(t => { t.skin?.dispose(); t.gskin?.dispose(); }); tiers.length = 0; own.forEach(g => g.dispose()); own.clear(); V.proxies.length = 0; V.piped.forEach(o => o.mesh?.geometry.dispose()); V.piped.clear(); for (const g of [V.pipeG, V.sprG, V.adoG]) g.clear(); V.sprinkles.length = V.adorns.length = 0; root.clear(); root.add(V.pipeG, V.sprG, V.adoG); },
    rebuild(c = V.cake) { V.clear(); V.cake = c; if (board && c.board !== null) { const R = boardR(c), sq = c.tiers[0]?.shape === 'square'; const b = mesh(keep(sq ? new THREE.BoxGeometry(R * 1.72, 0.05, R * 1.72) : new THREE.CylinderGeometry(R, R, 0.05, 72)), mats.get('board' + (c.board?.style || ''), () => ctx.mats.paper({ color: c.board?.style === 'gold' ? '#d9b25c' : '#f7f2ea', roughness: c.board?.style === 'gold' ? 0.3 : 0.5, metalness: c.board?.style === 'gold' ? 0.8 : 0 })), root, -0.026); b.name = 'board'; }
      c.tiers.forEach((_, i) => V.tier(i)); V.pipes(); V.sprinkle(); V.adorn(); return V; },
    tier(i) {
      const old = tiers[i]; if (old) { old.skin?.dispose(); old.gskin?.dispose(); old.g.removeFromParent(); }
      const t = V.cake.tiers[i], g = new THREE.Group(), T = tiers[i] = { t, g, skin: null, G: null, gskin: null, wet: null }; g.position.y = tierBase(V.cake, i); root.add(g); const H = layersHeight(t), last = t.layers.length - 1; T.H = H;
      const full = t.coat && (t.coat.cover ?? 1) > 0.997 || t.glaze && !t.coat && t.glaze.cover > 0.995; let y = 0; const bumpL = [];
      t.layers.forEach((l, k) => { const [dx, dz] = l.off || [0, 0]; bumpL.push([y, y + l.h, dx, dz]); if (!full) { const m = ctx.build.layer({ ...l.item, h: l.h }); m.position.set(dx, y, dz); m.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (live) o.raycast = () => {}; } }); m.name = 'layer'; g.add(m); if (k === last) T.top = m; } y += l.h; if (l.fill && k < last) { if (!full) { const b = mesh(keep(fillBand(t.shape, t.r * 0.985, l.fill.th, l.fill.even, k * 2.3 + i + 1)), mats.piped(l.fill.type, l.fill.color), g, y); b.position.x = dx * 0.5; b.position.z = dz * 0.5; b.name = 'fill'; } y += l.fill.th; } });
      const L = t.layers[last]; T.field = fieldOf(t, H); const o = outline(t.shape, NA); T.bump = bumpL.some(b => Math.hypot(b[2], b[3]) > 0.02) ? (j, a) => { const yy = H * j / (NS - 1), b = bumpL.find(q => yy <= q[1]) || bumpL[bumpL.length - 1]; return Math.max(0, b[2] * o.nx[a] + b[3] * o.nz[a]); } : null;
      if (t.coat || L?.fill) V.skin(i); if (live && L && !t.coat && !L.fill && !t.glaze) { T.wet = wetSkin(ctx, mats, t, L, H); T.wet.mesh.position.x = L.off?.[0] || 0; T.wet.mesh.position.z = L.off?.[1] || 0; keep(T.wet.mesh.geometry); g.add(T.wet.mesh); }
      if (t.glaze) { T.G = new Glaze({ type: t.glaze.type, color: t.glaze.colors?.[0] || '#d43b66', temp: t.glaze.temp ?? 20, r: t.r, H, shape: t.shape, saved: t.glaze }); V.film(i); }
      if (t.dowels && live && !V.cake.tiers[i + 1]) for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4; const d = mesh(keep(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 10)), mats.get('dowel', () => ctx.mats.plastic({ color: '#fffaf0' })), g, (t.shape === 'dome' ? H * topY(t.shape, 0.42) : H) + (t.coat?.th || 0) - 0.013); d.position.x = Math.sin(a) * t.r * 0.42; d.position.z = Math.cos(a) * t.r * 0.42; d.castShadow = false; d.visible = !t.glaze; (T.pins ||= []).push(d); }   // cortados rente: a cobertura de cima os esconde
      if (live) { const p = ctx.input.proxy(keep(prism(t.shape, tierRadius(t), Math.max(0.05, tierHeight(t)))), g); p.userData.tier = i; V.proxies[i] = p; } const dn = tiers[i - 1]; if (dn && Math.abs((dn.above || 0) - tierRadius(t)) > 0.005) { dn.above = tierRadius(t); for (const s of [dn.skin, dn.gskin]) if (s) { s.above = dn.above; s.update(); } } return T;
    },
    skin(i) { const T = tiers[i], t = T.t, L = t.layers[t.layers.length - 1], type = t.coat?.type || L?.fill?.type || 'buttercream'; if (T.skin) T.skin.dispose(); T.skin = createSkin(T.field, mats.skin(type), { crumbs: t.coat?.crumbs || 0, bump: T.bump }); T.skin.mesh.position.y = 0; T.g.add(T.skin.mesh); return T.skin; },
    film(i) { const T = tiers[i], g = T.G; T.pins?.forEach(d => { d.visible = false; }); T.gskin?.dispose(); T.gskin = createGlazeSkin(g, T.field, mats.film(g.type, g.colors), { detail: detailOf(ctx), bump: T.bump }); T.gskin.above = T.above || 0; if (T.above) T.gskin.update(); T.g.add(T.gskin.mesh); return T.gskin; },
    pipes(onlyLast = false) { const C = V.cake; if (!onlyLast) { V.piped.forEach(o => o.mesh?.geometry.dispose()); V.piped.clear(); V.pipeG.clear(); } const list = onlyLast ? C.piping.slice(-1) : C.piping, touched = new Set(); for (const s of list) { const k = s.type + s.color; let o = V.piped.get(k); if (!o) V.piped.set(k, o = { sink: new Sink(), type: s.type, color: s.color }); addStroke(o.sink, s, C, detailOf(ctx)); touched.add(o); } for (const o of touched) { const g = o.sink.geometry(); if (!o.mesh) o.mesh = mesh(g, mats.piped(o.type, o.color), V.pipeG); else { o.mesh.geometry.dispose(); o.mesh.geometry = g; } if (!live) o.sink = null; } },
    sprinkle(i) { const C = V.cake; if (i != null) { V.sprinkles[i]?.removeFromParent(); V.sprinkles[i]?.children.forEach(m => m.dispose?.()); V.sprinkles[i] = buildSprinkles(ctx, C.sprinkles[i], 160); V.sprG.add(V.sprinkles[i]); return V.sprinkles[i]; } V.sprinkles.forEach(g => g.children.forEach(m => m.dispose?.())); V.sprG.clear(); V.sprinkles = C.sprinkles.map(s => { const g = buildSprinkles(ctx, s, live ? 60 : 0); V.sprG.add(g); return g; }); },
    adorn() { V.adoG.clear(); V.adorns = V.cake.adorns.map((d, i) => { const m = ctx.build.adorn(d.item), h = new THREE.Group(); h.add(m); h.position.set(...d.pos); h.quaternion.set(...d.quat); h.scale.setScalar(d.scale || 1); h.userData.adorn = i; V.adoG.add(h); return h; }); }
  };
  if (cake) V.rebuild(cake); return V;
}
export { Field, gridNormals, topY, wrapPi };
