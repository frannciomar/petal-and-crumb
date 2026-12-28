import * as THREE from 'three';
import { NA, NS, NT, toRGB } from './field.js';
import { TAU, clamp, mix, wrapPi, rho, outline, domeOf } from './shape.js';
import { creamInfo, isPaste } from './creams.js';
import { Glaze, fluidity } from './glaze.js';
import { TIPS, Sink, addStroke, simplify, isKiss, strokeLength, normalAt } from './pipe.js';
import { KINDS, surfaceAt } from './sprinkle.js';
import { layersHeight, detailOf } from './view.js';
import { tierBase, tierHeight, tierRadius } from '../core/cake.js';
// O que cada ferramenta faz ao encostar. start/tick/end recebem c = { tier, x, y, z (bolo), n, side, moved, dt, e }.
const GRAMS = 380;       // g de creme por unidade³ de cobertura (rende como uma receita caseira)
export function createOps(K) {
  const { ctx, V, st, mats, P } = K, C = ctx.cake, W = new THREE.Vector3(), W2 = new THREE.Vector3(), loops = {}; for (const n of ['spread', 'pour', 'pipe', 'powder']) loops[n] = ctx.audio.loop(n);
  const cream = () => K.active(), last = () => C.data.tiers.length - 1, world = c => K.top.localToWorld(W.set(c.x, c.y, c.z)), color = (it) => it.color;
  // guarda em JSON o campo do andar e as medidas
  function commit(i, reason) {
    const T = V.tiers[i], t = T.t, s = T.field.stats(), L = t.layers[t.layers.length - 1];
    if (t.coat) { const c = t.coat; c.th = +clamp((s.side * NS + s.top * NT) / NR2, 0.01, 0.16).toFixed(3); c.smooth = +s.smooth.toFixed(3); c.cover = +s.cover.toFixed(3); c.texture = s.comb > 0.35 ? 'comb' : s.rough > 0.34 ? 'rustic' : 'smooth'; c.f = T.field.save(); c.color = T.field.multi ? T.field.color() : c.color; ctx.events.emit('coat:change', { tier: i, smooth: c.smooth, cover: c.cover }); }
    else if (L?.fill) { L.fill.th = +Math.max(0.012, s.top).toFixed(3); L.fill.even = +clamp(s.topCover * (1 - s.devTop / 0.05 * 0.6)).toFixed(3); const f = T.field.save(); L.fill.f = f; }
    K.touch(reason); return s;
  }
  const NR2 = NS + NT;
  const workable = i => { const t = C.data.tiers[i]; if (!t) return false; if (t.glaze) { K.hint('glazed'); return false; } return true; };
  // ------------------------------------------------------------------ espátula
  const spatula = {
    start(c, h) {
      const it = cream(), i = c.tier; if (i < 0 || !workable(i)) return false; const t = C.data.tiers[i], T = V.tiers[i], can = it && creamInfo(it.type).use, L = t.layers[t.layers.length - 1]; h.use = 0; h.load = it ? 0.09 : 0; h.vol = 0; h.before = T.field.stats(); C.checkpoint(); K.log();
      if (t.coat && isPaste(t.coat.type)) h.load = 0;
      if (!t.coat && it) { if (c.side || i < last() || ctx.job?.stepDef?.id === 'build.coat') { if (!can.includes('coat')) { K.hint('nocoat'); h.load = 0; return true; } t.coat = { type: it.type, color: it.color, flavor: it.flavor, th: 0.02, smooth: 0.3, cover: 0, texture: 'rustic', stage: 'crumb', crumbs: K.fridge.temp() < 12 ? 0.15 : 0.45, sealed: false }; if (L.fill) L.fill = null; else T.field.col.set(rep(toRGB(it.color))); if (T.wet) { T.wet.mesh.removeFromParent(); T.wet = null; } V.skin(i); }
        else if (!L.fill) { if (!can.includes('fill') && !can.includes('coat')) { K.hint('nofill'); h.load = 0; return true; } L.fill = { type: it.type, color: it.color, flavor: it.flavor, th: 0.02, even: 0.2 }; T.field.h.fill(0); T.field.col.set(rep(toRGB(it.color))); if (T.wet) { T.wet.mesh.removeFromParent(); T.wet = null; } V.skin(i); } }
      if (!t.coat && !L.fill) return false; if (it && t.coat && t.coat.type !== it.type && !isPaste(t.coat.type) && can.includes('coat')) { t.coat.type = it.type; V.skin(i); }
      const cur = t.coat ? t.coat.color : L.fill.color; if (it && cur !== it.color) T.field.multi = true; h.tier = i; h.rgb = it ? toRGB(it.color) : null; h.i = i; if (t.coat?.sealed && t.coat.stage === 'crumb' && h.load) t.coat.stage = 'final'; return true;
    },
    tick(c, h) {
      const T = V.tiers[h.i]; if (!T || c.tier !== h.i) { loops.spread.set(0); return; } const t = T.t, y = c.y - T.g.position.y, d = Math.hypot(c.x - h.px, c.y - h.py, c.z - h.pz) || 0, first = h.px == null, n = first ? 1 : Math.min(14, Math.ceil(d / 0.055)); if (!first && d < 0.004) { loops.spread.set(0); return; }
      const fillOnly = !t.coat, cap = fillOnly ? 0.085 : t.coat.stage === 'crumb' ? 0.055 : 0.085, it = cream(), warm = it ? clamp((it.temp - creamInfo(it.type).set) / 20, -0.4, 0.6) : 0;
      for (let k = 1; k <= n; k++) { const f = k / n, X = first ? c.x : mix(h.px, c.x, f), Y = first ? y : mix(h.py, c.y, f) - T.g.position.y, Z = first ? c.z : mix(h.pz, c.z, f); const v = T.field.dab(X, Y, Z, 0.34, { dep: h.load > 0 ? 0.03 : 0, lev: 0.34 + warm * 0.2, rough: 0.42 - warm * 0.25, color: h.rgb, cap, top: fillOnly ? true : null }); h.vol += v; h.use += v * GRAMS; if (h.load > 0) { h.load -= v; if (h.load <= 0 || h.use >= (it?.g ?? 0)) { h.load = h.use >= (it?.g ?? 0) ? 0 : 0.09; if (h.load) K.reload?.(); } } }
      if (t.coat?.crumbs && T.skin) { const k = Math.min(0.03, d * 0.05); t.coat.crumbs = +clamp(t.coat.crumbs - k * (t.coat.sealed ? 1 : 0.12), t.coat.sealed ? 0 : 0.12).toFixed(3); T.skin.crumbs = t.coat.crumbs; } h.dirty = T; h.px = c.x; h.py = c.y; h.pz = c.z; loops.spread.set(clamp(d * 12, 0.15, 0.8), 0.9 + c.dt);
    },
    end(h) {
      loops.spread.set(0); if (h.i == null) return; const T = V.tiers[h.i], t = T?.t; if (!t) return; const it = cream(); if (it && h.use > 1) K.spend(it, h.use); const s = commit(h.i, 'spread'), L = t.layers[t.layers.length - 1];
      if (!t.coat && L.fill) { if (s.topCover > 0.86 && !L.fill.ok) { L.fill.ok = 1; ctx.tech('fill', L.fill.even, { type: L.fill.type }); K.good(L.fill.even); } else if (!L.fill.ok) ctx.say('center.fillmore', { vars: { p: Math.round(s.topCover * 100) }, sec: 5 }); }
      else if (t.coat && s.cover > 0.93 && !t.coat[t.coat.stage]) { const q = clamp(0.45 + s.smooth * 0.6); t.coat[t.coat.stage] = 1; ctx.tech(t.coat.stage === 'crumb' ? 'crumbcoat' : 'coat', q, { type: t.coat.type }); if (t.coat.stage === 'crumb' && s.side > 0.03) K.hint('chill'); K.good(q); } else if (t.coat && s.cover <= 0.93) ctx.say('center.coatmore', { vars: { p: Math.round(s.cover * 100) }, sec: 5 });
    }
  };
  const rep = c => { const a = new Float32Array(NA * NR2 * 3); for (let i = 0; i < a.length; i++) a[i] = c[i % 3]; return a; };
  // ------------------------------------------------------------------ raspador
  const scraper = {
    start(c, h) { const i = c.tier; if (i < 0 || !workable(i)) return false; const t = C.data.tiers[i], L = t.layers[t.layers.length - 1]; if (!t.coat && !(L.fill && !c.side)) { K.hint('needcoat'); return true; } h.i = i; h.B = {}; h.side = c.side; h.q0 = V.tiers[i].field.stats().smooth; C.checkpoint(); K.log(); return true; },
    tick(c, h) { if (h.i == null || c.tier !== h.i || c.side !== h.side) { loops.spread.set(0); return; } const T = V.tiers[h.i], a = Math.atan2(c.x, c.z) / TAU * NA; if (h.a == null) { h.a = a; return; } let d = a - h.a; d -= Math.round(d / NA) * NA; const n = Math.min(NA, Math.floor(Math.abs(d))); if (!n) { loops.spread.set(Math.abs(d) > 0.05 ? 0.25 : 0); return; } const s = Math.sign(d); for (let k = 1; k <= n; k++) T.field.bladeAt(Math.round(h.a + s * k), !c.side, h.B, { comb: st.comb && c.side ? 1 : 0 }); h.a += s * n; h.turn = (h.turn || 0) + n; h.dirty = T; h.bead = clamp(h.B.load || 0, 0, 0.6); loops.spread.set(clamp(n * 0.12, 0.2, 0.7), 1.25); },
    end(h) { loops.spread.set(0); if (h.i == null || !h.turn) return; const s = commit(h.i, 'smooth'); if (h.turn > NA * 0.6 && (s.smooth > h.q0 + 0.03 || s.smooth > 0.85) && s.cover > 0.8) { ctx.tech('smooth', s.smooth, { comb: !!st.comb }); K.good(s.smooth); } }
  };
  // ------------------------------------------------------------------ faca / nivelador
  const cutter = {
    start(c, h) { const i = c.tier; if (i < 0) return false; const t = C.data.tiers[i], L = t.layers[t.layers.length - 1]; h.wait = 0; if (i !== last() || t.coat || t.glaze || L.fill) { K.hint('nocut'); return true; } h.i = i; h.y = c.side ? c.y - V.tiers[i].g.position.y : K.guides.levels(i)[0] ?? layersHeight(t) - 0.01; h.ang = 0; h.err = 0; h.wire = ctx.progress.best('cutter')?.id === 'leveler'; return true; },
    tick(c, h) {
      if (h.i == null || h.done) return; const T = V.tiers[h.i], t = T.t, L = t.layers[t.layers.length - 1], H = T.H, lo = H - L.h + 0.08, yy = c.side ? c.y - T.g.position.y : h.y; const a = Math.atan2(c.x, c.z);
      // primeiro a mira: a linha acompanha o dedo e encaixa no nível certo; parou (ou andou de lado), começa a cortar. Soltar antes disso não corta nada
      if (!h.go) { const raw = clamp(yy, lo, H + domeOf(L.item) * 0.6), s = K.guides.near(h.i, raw); h.y += ((s ?? raw) - h.y) * (h.wait ? 0.4 : 1); if (Math.abs(raw - (h.yw ?? raw)) > 0.02) { h.yw = raw; h.wait = 0.01; } h.yw ??= raw; h.wait += c.dt; h.a1 ??= a; K.guides.cut(h.i, h.y, { snap: s != null }); if (h.wait < 0.55 && Math.abs(wrapPi(a - h.a1)) < 0.3) return; h.go = true; h.pa = a; h.a0 = a; ctx.buzz(8); ctx.audio.play('metal', { vol: 0.4 }); return; }
      K.guides.cut(h.i, null); { h.err += Math.abs(yy - h.y) * Math.abs(wrapPi(a - h.pa)) * 0.4; }
      const d = wrapPi(a - h.pa) * (h.wire ? 1.7 : 1); h.pa = a; h.ang += d; if (!h.ring && Math.abs(h.ang) > 0.08) { h.ring = groove(t.shape, t.r, h.a0, Math.sign(h.ang)); T.g.add(h.ring); } if (h.ring) { h.ring.position.y = h.y; h.ring.geometry.setDrawRange(0, Math.min(96, Math.round(Math.abs(h.ang) / TAU * 96)) * 6); } h.depth = clamp(Math.abs(h.ang) / 1.2);
      if (Math.abs(d) > 0.004) { h.snd = (h.snd || 0) + Math.abs(d); if (h.snd > 0.32) { h.snd = 0; ctx.audio.play('cut', { vol: 0.8 }); ctx.fx.burst('crumb', world(c), 5, { color: [t.layers[t.layers.length - 1].item.color, '#b9702c'], spread: 0.1, v: 0.5, up: 0.6 }); } } if (Math.abs(h.ang) >= TAU * 0.99) { h.done = h.back = true; slice(h); }
    },
    end(h) { K.guides.cut(0, null); h.ring?.removeFromParent(); h.ring?.geometry.dispose(); }
  };
  function groove(shape, r, a0, dir) { const p = [], id = []; for (let i = 0; i <= 96; i++) { const a = a0 + dir * i / 96 * TAU, R = r * rho(shape, a) * 0.995 + 0.004, x = Math.sin(a) * R, z = Math.cos(a) * R; p.push(x, -0.009, z, x, 0.009, z); if (i < 96) { const k = i * 2; id.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id); const m = new THREE.Mesh(g, mats.get('groove', () => new THREE.MeshBasicMaterial({ color: '#2a1408', side: THREE.DoubleSide }))); m.raycast = () => {}; return m; }
  function slice(h) {
    const t = C.data.tiers[h.i], L = t.layers[t.layers.length - 1], H = layersHeight(t), base = H - L.h, hb = clamp(h.y - base, 0.06, L.h), dome = domeOf(L.item), top = L.h - hb, err = clamp(h.err * 3), mk = { ...L.item }; ctx.audio.play('squish'); C.checkpoint();
    if (top < L.h * 0.32 || top < 0.09) { const waste = clamp((top - 0.02) / L.h), q = clamp(1 - waste * 1.6 - err * 0.5 - (L.item.leveled ? 0.2 : 0)); K.log({}); const capItem = { ...mk, id: mk.id + 'c', h: Math.max(0.05, top + 0.03), leveled: dome < 0.004 }; L.h = +hb.toFixed(3); L.item = { ...L.item, h: L.h, leveled: true }; K.touch('cut'); V.tier(h.i); K.scrap(capItem, h.i); ctx.tech('level', q); K.good(q); return; }
    const up = { ...mk, id: mk.id + 'b', h: +top.toFixed(3), place: 'center', slot: null }; L.h = +hb.toFixed(3); L.item = { ...L.item, h: L.h, leveled: true }; K.log({ remove: [up.id] }); K.touch('cut'); V.tier(h.i); K.toStand(up, h.i); ctx.tech('level', clamp(1 - err * 0.6 - Math.abs(hb - top) / (hb + top) * 0.3), { torte: true }); K.good(1 - err); K.hint('torte');
  }
  // ------------------------------------------------------------------ calda
  const syrup = {
    start(c, h) { const T = V.tiers[c.tier]; if (!T) return false; if (!T.wet) { K.hint('nosoak'); return true; } h.i = c.tier; h.m0 = T.wet.mean().mean; C.checkpoint(); K.log(); return true; },
    tick(c, h) { const T = V.tiers[h.i]; if (!T?.wet || c.side) return; const d = Math.hypot(c.x - (h.px ?? c.x + 1), c.z - (h.pz ?? c.z)); if (d < 0.012) return; T.wet.dab(c.x, c.z, 0.4, clamp(d, 0.02, 0.12) * 1.9); h.px = c.x; h.pz = c.z; h.s = (h.s || 0) + d; if (h.s > 0.35) { h.s = 0; ctx.audio.play('squish', { vol: 0.35, pitch: 1.4 }); ctx.fx.burst('drop', world(c), 2, { color: '#e09a38', size: 0.03, v: 0.4, up: 0.5 }); } },
    end(h) { const T = V.tiers[h.i]; if (!T?.wet) return; const w = T.wet.mean(), L = T.t.layers[T.t.layers.length - 1]; L.soak = +clamp(w.mean).toFixed(3); K.touch('soak'); if (w.mean > 0.28 && !L.sk) { L.sk = 1; const q = clamp(1 - Math.abs(w.mean - 0.5) * 1.3) * (0.5 + 0.5 * w.even); ctx.tech('soak', q); K.good(q); } else if (!L.sk) ctx.say('center.soakmore', { vars: { p: Math.round(clamp(w.mean / 0.28) * 100) }, sec: 5 }); if (w.mean > 0.9) K.hint('soggy'); }
  };
  // ------------------------------------------------------------------ saco de confeitar
  let mSink = null;
  const bag = {
    start(c, h) { const it = K.bagCream(); if (!it) { K.hint('bagempty'); return true; } C.checkpoint(); K.log(); const tip = TIPS[st.nozzle] || TIPS.star, I = creamInfo(it.type), soft = clamp((it.temp - I.set - 6) / 16) * 0.8 + Math.max(0, 0.55 - (it.visc ?? 0.7)); h.s = { nozzle: st.nozzle, type: it.type, color: it.color, size: tip.size, soft: +clamp(soft).toFixed(2), tier: c.tier, pts: [[c.x, c.y, c.z]], press: [0.25], q: 0.7 }; h.it = it; h.t = 0; h.use = 0; h.mesh = new THREE.Mesh(new THREE.BufferGeometry(), mats.piped(it.type, it.color)); h.mesh.castShadow = h.mesh.receiveShadow = true; h.mesh.raycast = () => {}; h.mesh.frustumCulled = false; V.root.add(h.mesh); return true; },
    tick(c, h) {
      const s = h.s; if (!s) return; h.t += c.dt; const flow = clamp(h.t * 6), P0 = s.pts[s.pts.length - 1], d = Math.hypot(c.x - P0[0], c.y - P0[1], c.z - P0[2]), n = s.pts.length - 1; if (h.use > h.it.g) { loops.pipe.set(0); return; } let changed = false;
      const big = d > 0.6; h.sp = mix(h.sp || 0, d / Math.max(c.dt, 0.004), 0.25);
      if (n === 0 && d < s.size * 0.55) { const g = Math.min(1.9, s.press[0] + c.dt * 1.5 * (1.95 - s.press[0]) * flow); changed = g !== s.press[0]; h.use += (g ** 3 - s.press[0] ** 3) * s.size ** 3 * 5 * GRAMS; s.press[0] = g; h.grow = g; }
      else if (d > 0.014 && !big) { if (n === 0) s.press[0] = Math.min(s.press[0], 1.15); const pr = clamp(Math.sqrt(flow * 0.55 / Math.max(0.12, h.sp)), 0.5, 1.4), w = mix(s.press[s.press.length - 1], pr, 0.3); s.pts.push([c.x, c.y, c.z]); s.press.push(w); h.use += Math.PI * (s.size * w) ** 2 * d * GRAMS; changed = true; if (s.pts.length > 150) [s.pts, s.press] = simplify(s.pts, s.press, 90, 0.002); }
      else if (n > 0 && d < 0.006) { const g = Math.min(1.5, s.press[n] + c.dt * 0.5); if (g !== s.press[n]) { s.press[n] = g; changed = true; } }
      if (changed) { const S = new Sink(); addStroke(S, s, C.data, Math.min(0.85, detailOf(ctx))); h.mesh.geometry.dispose(); h.mesh.geometry = S.geometry(); } loops.pipe.set(changed ? 0.5 : 0.12, 0.9 + (h.sp || 0) * 0.08);
    },
    end(h) {
      loops.pipe.set(0); const s = h.s; h.mesh?.removeFromParent(); h.mesh?.geometry.dispose(); if (!s) return; if (s.press[0] < 0.45 && s.pts.length < 2) return; const pr0 = s.press.slice(2, -2); [s.pts, s.press] = simplify(s.pts, s.press); const kiss = isKiss(s); if (kiss) { s.pts = [s.pts[0]]; s.press = [Math.max(...s.press)]; }
      // regularidade: cordão com largura constante; pingos do mesmo tamanho e espaçados por igual
      let q; if (kiss) { const same = C.data.piping.filter(p => p.nozzle === s.nozzle && p.pts.length === 1 && p.tier === s.tier).slice(-3); if (!same.length) q = 0.75; else { const l = same[same.length - 1], ds = Math.abs(l.press[0] - s.press[0]) / s.press[0], gap = D3(l.pts[0], s.pts[0]), g2 = same[1] ? D3(same[same.length - 2].pts[0], l.pts[0]) : gap; q = clamp(1.05 - ds * 1.1 - Math.min(0.5, Math.abs(gap - g2) / Math.max(0.05, g2) * 0.6)); } } else { const m = pr0.reduce((a, b) => a + b, 0) / (pr0.length || 1) || 1, dv = Math.sqrt(pr0.reduce((a, b) => a + (b - m) ** 2, 0) / (pr0.length || 1)); q = clamp(1.05 - dv / m * 1.8); }
      s.q = +(q * (1 - s.soft * 0.4)).toFixed(2); C.data.piping.push(s); V.pipes(true); K.spend(h.it, h.use); const len = +strokeLength(s).toFixed(2); K.touch('pipe'); ctx.events.emit('pipe:stroke', { nozzle: s.nozzle, len, q: s.q }); ctx.tech('pipe', s.q, { nozzle: s.nozzle, kiss }); if (s.soft > 0.55) K.hint('soft'); ctx.audio.play('plop', { vol: 0.35, pitch: 1.5 });
    }
  };
  const D3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // ------------------------------------------------------------------ despejar glaçagem
  let flow = null;     // { i, G, idle } escorrendo mesmo depois de soltar
  function settle(force) { if (!flow) return; const { i, G } = flow, T = V.tiers[i]; if (T?.G !== G) { flow = null; return; } const s = G.stats(), t = T.t; t.glaze = G.save(); K.touch('glaze'); const full = s.film > 0.72, L = G.drips.filter(d => d.len > 0.05); flow = null; let q; if (full) q = clamp(0.35 + s.cover * 0.65); else { const r = s.dev / (s.mean + 0.01); q = clamp(clamp(L.length / Math.max(4, G.r * 12)) * 0.4 + (1 - Math.abs(s.mean / G.H - 0.42) * 1.3) * 0.4 + clamp(1 - Math.abs(r - 0.35) * 1.6) * 0.3) * (s.top > 0.9 ? 1 : 0.6); } if (!force || s.cover > 0.1) { ctx.tech(full ? 'glaze' : 'drip', q, { type: G.type, cover: s.cover }); K.good(q); } ctx.tasks.add({ type: 'set', station: 'center', dur: K.fridge.temp() < 10 ? 60 : 300, data: { cake: C.data.id, tier: i } }); }
  const pour = {
    start(c, h) {
      const it = h.item && ctx.store.get(h.item.id); if (!it || c.tier < 0) return false; const i = c.tier, t = C.data.tiers[i]; if (i !== last()) { K.hint('pourtop'); return true; } const f = fluidity(it.type, it.temp); h.it = it; h.use = 0; if (f < 0.05) { K.hint('cold'); return true; } const T = V.tiers[i]; C.checkpoint(); K.log(); h.ok = true; h.i = i; h.f = f;
      if (T.G && t.glaze && (flow?.G === T.G || t.glaze.type === it.type)) { T.G.live = true; if (T.G.addColor(it.color)) V.film(i); T.G.temp = Math.max(T.G.temp, it.temp * 0.6 + T.G.temp * 0.4); if (!T.G.drips.length) T.G.drips = []; } else { T.G = new Glaze({ type: it.type, color: it.color, temp: it.temp, r: tierRadius({ ...t, glaze: null }) - (t.coat?.th || 0), H: T.H, shape: t.shape }); t.glaze = { type: it.type, colors: [it.color], cover: 0, temp: it.temp, drips: [] }; if (T.wet) { T.wet.mesh.removeFromParent(); T.wet = null; } V.film(i); } flow = { i, G: T.G, idle: 0 }; T.G.temp = it.temp; h.stream = ctx.fx.stream({ material: mats.solid(it.type, it.color), visc: clamp(1 - f) }); return true;
    },
    tick(c, h) { if (!h.ok || c.tier !== h.i) { h.stream?.off(); loops.pour.set(0); h.on = false; return; } const G = V.tiers[h.i].G; if (h.use >= h.it.g) { h.stream.off(); loops.pour.set(0); h.on = false; return; } const q = 0.062 * (0.45 + 0.55 * h.f); world(c); K.lip(W2); h.stream.set(W2, W, 0.05 + 0.03 * (1 - h.f)); loops.pour.set(0.55, 0.8 + 0.4 * h.f); h.on = h.stream.landed; if (h.on) { h.q = q; h.x = c.x; h.z = c.z; h.use += q * c.dt * 950; flow = { i: h.i, G, idle: 0 }; } },
    end(h) { h.stream?.off(); const s = h.stream; if (s) setTimeout(() => s.dispose(), 2500); loops.pour.set(0); if (h.it && h.use > 1) K.spend(h.it, h.use); }
  };
  let fAcc = 0; function flowTick(dt, h) { if (!flow) return; const T = V.tiers[flow.i]; if (!T || T.G !== flow.G) { flow = null; return; } const on = h?.on && h.i === flow.i; T.G.step(dt, on ? h.q : 0, h?.x || 0, h?.z || 0, K.fridge.temp()); if ((fAcc += dt) > (ctx.settings.quality === 'low' ? 0.05 : 0.025)) { fAcc = 0; T.gskin.update(); } if (on) flow.idle = 0; else if (T.G.moving) flow.idle = Math.max(0, flow.idle - dt); else if ((flow.idle += dt) > 0.6) { T.gskin.update(); settle(); } if (flow && (flow.age = (flow.age || 0) + dt) > 40 && !on) settle(); }
  // ------------------------------------------------------------------ granulado
  const shake = {
    start(c, h) { if (!C.data.tiers.length) { K.hint('nocake'); return false; } const k = h.kind; C.checkpoint(); K.log(); let i = C.data.sprinkles.length - 1; if (i < 0 || C.data.sprinkles[i].type !== k || C.data.sprinkles[i].pts.length > 300) { C.data.sprinkles.push({ type: k, color: k === 'nonpareils' ? 'mix' : null, pts: [] }); i++; V.sprinkle(i); } h.i = i; h.n = 0; h.acc = 0; h.drop = []; return true; },
    tick(c, h) {
      const s = C.data.sprinkles[h.i], G = V.sprinkles[h.i], K0 = KINDS[h.kind]; if (!s || !G) return; const total = C.data.sprinkles.reduce((a, b) => a + b.pts.length, 0); if (total > 900) { K.hint('enough'); return; }
      const push = (x, y, z, n, k) => { const p = [x, y, z, n.x, n.y, n.z].map(v => +v.toFixed(3)); if (k != null) p.push(k); if (s.pts.length % 150 === 149) { s.pts.push(p); V.sprinkle(h.i); return; } G.userData.push(p, s.pts.length); s.pts.push(p); h.n++; };
      if (h.kind === 'berries') { if (h.lx == null || Math.hypot(c.x - h.lx, c.y - h.ly, c.z - h.lz) > (c.snap === 'mark' ? 0.16 : 0.27)) { if (c.snap === 'mark' && C.data.sprinkles.some(q => q.type === 'berries' && q.pts.some(p => Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z) < 0.12))) return; const k = h.fruit ?? h.n % 4; if (c.side) { if (!h.told) { h.told = 1; K.hint('fruittop'); } return; } push(c.x, c.y - 0.012, c.z, c.n, k); h.lx = c.x; h.ly = c.y; h.lz = c.z; ctx.audio.play('plop', { vol: 0.5, pitch: 1.2 }); ctx.buzz(6); } return; }
      h.acc += c.dt * K0.rate * (0.55 + Math.min(1.4, c.moved * 30)); loops.powder.set(0.5); while (h.acc >= 1) { h.acc--; const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * (c.side ? 0.12 : 0.19); if (c.side) { const n = c.n, tx = n.z, tz = -n.x, u = Math.cos(a) * r, y = c.y + Math.sin(a) * r, i = c.tier; if (i < 0) continue; const y0 = tierBase(C.data, i), H = tierHeight(C.data.tiers[i]); if (y < y0 + 0.01 || y > y0 + H - 0.01) continue; const x = c.x + tx * u, z = c.z + tz * u, an = Math.atan2(x, z), R = K.radiusAt(i, an, y - y0); push(Math.sin(an) * R, y, Math.cos(an) * R, normalAt(C.data, [Math.sin(an) * R, y, Math.cos(an) * R], i, W2)); }
        else { const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, q = K.topAt(x, z); if (q) push(x, q.y, z, W2.set(0, 1, 0)); } }
      if (Math.random() < c.dt * 30) { world(c); W.y += 0.35; ctx.fx.burst(h.kind === 'sugardust' ? 'flour' : h.kind === 'cocoadust' ? 'cocoa' : 'sugar', W, 2, { color: h.color, spread: 0.2, v: 0.1, up: -0.5, size: /dust/.test(h.kind) ? 0.09 : 0.03 }); }
    },
    end(h) { loops.powder.set(0); if (h.n) K.touch('sprinkle'); }
  };
  // ------------------------------------------------------------------ pinos de sustentação
  const dowel = { start(c, h) { const i = c.tier; if (i < 0) return false; const t = C.data.tiers[i]; if (i !== last() || c.side) { K.hint('dowel'); return true; } if (t.dowels) return true; C.checkpoint(); K.log(); t.dowels = true; K.touch('dowels'); V.tier(i); for (let k = 0; k < 4; k++) setTimeout(() => { ctx.audio.play('wood', { pitch: 1 + k * 0.06, vol: 0.7 }); ctx.buzz(8); }, k * 130); ctx.tech('stack', 0.95, { dowels: true }); h.back = true; return true; }, tick() {}, end() {} };
  return { spatula, scraper, cutter, syrup, bag, pour, shake, dowel, flowTick, settle, commit, get flowing() { return !!flow; }, hush() { for (const k in loops) loops[k].set(0); }, surfaceAt, outline };
}
