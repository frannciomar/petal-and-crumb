import * as THREE from 'three';
import { BATTERS, CREAMS, PASTES, INGREDIENTS } from '../data/catalog.js';
import { makeCream, makePaste } from '../core/items.js';
import * as Q from './chem.js';
import { createSurface, levelTable } from './surface.js';
import { createPourer } from './pour.js';
import { lathe, tor, tube, sph, put, fuse, free, rbox } from './geo.js';
import { POS } from './layout.js';
import { openMenu, ask, ICON } from './menus.js';
const { clamp, lerp } = Q, V3 = THREE.Vector3;
// Vasilhas móveis (tigela, panela, tigelinha), o que há dentro delas e como passam de um lugar a outro.
export const SITES = { scale: { p: POS.scale, view: 'bench' }, hob: { p: POS.hob, view: 'bench' }, mixer: { p: POS.mixer, only: 'bowl', view: 'bench' }, side: { p: POS.side, view: 'bench' }, micro: { p: POS.micro, view: 'micro' } };
const SHAPE = {
  bowl: { R: 1.0, H: 0.96, home: 'scale', rad: y => 0.42 + 0.58 * Math.sqrt(Math.max(0, 1 - (1 - y / 0.96) ** 2)) },
  pot: { R: 0.66, H: 0.8, home: 'hob', rad: y => 0.66 * (y < 0.12 ? 0.86 + 0.14 * Math.sqrt(1 - (1 - y / 0.12) ** 2) : 1) },
  dish: { R: 0.6, H: 0.52, home: 'side', rad: y => 0.6 * (0.5 + 0.5 * Math.sqrt(Math.max(0, 1 - (1 - y / 0.52) ** 2))) }
};
export function createVessels(L) {
  const { ctx, M, g, s } = L, all = {}, W = new V3(), lipA = new V3(), lipB = new V3(), pour = createPourer(L); s.v ||= {}; let held = null, tilt = 0, flowed = null;
  const dummy = new THREE.Object3D(), tint = new THREE.Color(), rgb = [0, 0, 0];
  const DS = { side: THREE.DoubleSide }, tone = (m, role) => { ctx.theme?.paint(m, role); return m; };
  const shellMat = id => { const e = ctx.progress.era, b = ctx.progress.best('bowl')?.id || 'claybowl', steel = () => tone(M.steel({ color: '#f0efec', metalness: 0.62, roughness: 0.24, ...DS }), 'metal'); if (id === 'bowl') return b === 'steelbowl' ? steel() : b === 'copperbowl' ? M.copper(DS) : tone(M.clay({ ...DS, color: '#b06a42' }), 'utensil'); if (id === 'pot') return e < 3 ? tone(M.clay({ ...DS, color: '#8a4a2c' }), 'utensil') : e < 5 ? M.copper(DS) : steel(); return e < 5 ? tone(M.ceramic({ ...DS, color: '#f3ead8' }), 'utensil') : L.glass({ ...DS, thickness: 0.05, opacity: 0.2 }); };
  // casca de parede dupla, borda enrolada e pé; panela com alças rebitadas
  function shell(v) {
    if (v.shell) free(v.shell); const { R, H, rad } = SHAPE[v.id], o = v.shell = new THREE.Group(), in0 = new THREE.Group(), m = shellMat(v.id), K = L.K, metal = m.metalness > 0.5, th = metal ? 0.025 : v.id === 'dish' ? 0.03 : 0.055, n = L.low ? 8 : 14, lip = v.id === 'dish' ? 0.02 : 0.05, p = []; const foot = rad(0) + th * 0.6;
    p.push([0, 0.012], [foot - 0.05, 0.012], [foot - 0.04, 0], [foot, 0], [foot + 0.005, 0.02]); for (let i = v.id === 'pot' ? 1 : 0; i <= n; i++) { const y = H * i / n; p.push([rad(y) + th * (0.6 + 0.4 * i / n), y + 0.022]); } p.push([R + th + lip * 0.6, H + 0.02], [R + th + lip, H + 0.035], [R + th + lip * 0.8, H + 0.055], [R + th * 0.6, H + 0.062], [R, H + 0.045]); for (let i = n - 1; i >= 0; i--) p.push([rad(H * i / n), H * i / n + 0.035]); p.push([0.001, 0.035]);
    put(in0, lathe(p, L.low ? 42 : 56), m); if (v.id === 'pot') for (const q of [-1, 1]) { const a = 0.35, c = Math.cos(a) * q, s1 = Math.sin(a) * q, at = (r, t, y) => [c * r - s1 * t, y, s1 * r + c * t], hy = H * 0.76; put(in0, tube([at(R + 0.02, -0.2, hy), at(R + 0.13, -0.17, hy + 0.03), at(R + 0.17, 0, hy + 0.04), at(R + 0.13, 0.17, hy + 0.03), at(R + 0.02, 0.2, hy)], 0.032, 20, 8), metal ? K.accent() : m); for (const t of [-0.2, 0.2]) put(in0, sph(0.05, 10, 6), metal ? K.steel() : m, ...at(R + 0.03, t, hy)); }
    if (v.id === 'bowl' && metal) put(in0, tor(R * 0.985 + 0.02, 0.012, 6, 56), K.steel(), 0, H * 0.86, 0, { rx: Math.PI / 2, cast: false }); fuse(in0); o.add(in0); if (v.id === 'dish' && ctx.progress.era >= 5) o.traverse(c => { c.castShadow = false; }); v.metal = metal; v.tilt.add(o);
  }
  for (const id in SHAPE) {
    const sh = SHAPE[id], group = new THREE.Group(), tl = new THREE.Group(), st = s.v[id] ||= { site: sh.home, mix: Q.newMix() }; group.name = id; group.add(tl); g.add(group);
    const mat = M.batter({ color: '#ffffff', vertexColors: true, bumpScale: 0.35 }), surf = createSurface(mat, { R: sh.R }); tl.add(surf.mesh); if (id === 'dish') surf.mesh.renderOrder = 1;
    const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), M.fruit({ color: '#ffffff', roughness: 0.16 }), 18), blocks = new THREE.InstancedMesh(rbox(1, 1, 1, 0.12), M.butter({ color: '#ffffff' }), 18); for (const i of [balls, blocks]) { i.count = 0; i.setColorAt(0, tint.set('#fff')); i.frustumCulled = false; i.raycast = () => {}; i.castShadow = false; tl.add(i); }
    const v = all[id] = { id, st, group, tilt: tl, surf, mat, balls, blocks, ...sh, tab: levelTable(sh.rad, sh.H), visc: 0, stir: 0, fresh: 1, T0: 0, color: [230, 230, 230], power: 0, still: 9, chk: 0, item: null, chunks: '' };
    v.steam = ctx.fx.emitter('steam', () => ctx.nav.toWorld(W.set(group.position.x + (Math.random() - 0.5) * v.R, group.position.y + v.H, group.position.z), 'left'), 0, { spread: 0.5 });
    if (!SITES[st.site]) st.site = sh.home; v.unlisten = ctx.input.add(group, { station: 'left', cursor: 'grab', plane: 0.9, onDown(e) { return L.busyAt?.(v, e) === true ? false : undefined; }, onMove(e) { if (e.dist > 9 && !held) take(v, e); }, onTap() { v.surf.drop((Math.random() - 0.5) * v.R, 0, 0.3, v.color, 0, 0, 1.2); ctx.audio.play(v.metal ? 'clink' : 'tap', { vol: 0.5 }); if (Q.total(v.st.mix) < 1 || !menu(v)) hint(v); } });
  }
  function settle() { const used = {}; for (const v of Object.values(all)) { let k = v.st.site; if (used[k] || (k === 'mixer' && !ctx.progress.best('mixer')) || (k === 'micro' && !ctx.progress.best('micro'))) k = [v.home, 'side', 'scale', 'hob'].find(x => !used[x]); used[k] = 1; v.st.site = k; place(v); } }
  const place = v => { v.group.position.set(...SITES[v.st.site].p); v.group.rotation.set(0, 0, 0); v.group.scale.setScalar(1); if (v.group.parent !== g) g.add(v.group); v.tilt.position.set(0, 0, 0); v.tilt.rotation.set(0, 0, 0); v.surf.wake(1); };
  const at = site => Object.values(all).find(v => v.st.site === site && v !== held?.v);
  const goHome = v => { const free1 = [v.st.site, v.home, 'side', 'scale', 'hob'].find(k => !at(k) || at(k) === v); v.st.site = free1; place(v); ctx.save.touch(); };

  // ---------- transporte e despejo
  function take(v, e) {
    if (held || ctx.carry.item) return; if (!v.item && Q.total(v.st.mix) > 10) { v.still = 1; check(v); } L.aids?.still(v.group); const box = new THREE.Group(); g.add(box); box.position.copy(v.group.position); box.add(v.group); v.group.position.set(0, 0, 0); const item = v.item && Q.total(v.st.mix) > 5 ? sync(v, true) : { kind: 'vessel', id: v.id };
    held = { v, box, item, from: v.st.site, dst: null }; tilt = 0; if (!ctx.carry.take(e, { item, object: box, onCancel() { const at0 = ctx.nav.toLocal(v.group.getWorldPosition(new V3()), 'left'); at0.x += v.tilt.position.x; at0.z += v.tilt.position.z; at0.y += v.tilt.position.y; drop(v, null); L.aids.glide(v.group, at0); box.removeFromParent(); if (ctx.nav.station !== 'left' && !v.item) hint(v); } })) { held = null; place(v); }
  }
  function drop(v, site) { if (site) { v.st.site = site; ctx.audio.play(v.metal ? 'metal' : 'putdown', { vol: 0.4 }); } endPour(); held = null; tilt = 0; goHome(v); L.focus = v; L.onSite?.(v); L.dirtyLabels = true; if (site === 'mixer' && !L.s.mixer && Q.total(v.st.mix) > 10) ctx.say('left.mixerTap', { sec: 4 }); }
  ctx.events.on('carry:drop', ({ item, station }) => { if (held && item === held.item && station !== 'left') { const v = held.v; v.item = null; empty(v); held = null; tilt = 0; v.st.site = v.home; goHome(v); } });
  const mine = i => held && (i.kind === 'vessel' || i === held.item);
  for (const k in SITES) L.zone({ station: 'left', at: () => [SITES[k].p[0], 0.9 + (k === 'micro' ? 3.6 : 0), SITES[k].p[2]], r: k === 'micro' ? 2.4 : 1.15, mark: () => [{ x: SITES[k].p[0], y: SITES[k].p[1] + 0.03, z: SITES[k].p[2], r: held ? held.v.rad(0) + 0.24 : 0.7 }], why: i => !mine(i) || Q.total(held.v.st.mix) > 0.6 && at(k) ? null : k === held.from ? null : k === 'micro' ? (ctx.progress.best('micro') && held.v.id === 'bowl' ? 'left.a.nobowl' : at(k) ? 'left.a.busy' : null) : k === 'mixer' && held.v.id !== 'bowl' ? (ctx.progress.best('mixer') ? 'left.a.onlybowl' : null) : at(k) ? 'left.a.busy' : null, accepts: i => mine(i) && !at(k) && (!SITES[k].only || SITES[k].only === held.v.id) && (k !== 'mixer' || !!ctx.progress.best('mixer')) && (k !== 'micro' || (!!ctx.progress.best('micro') && L.micro?.canTake())), onDrop() { const v = held.v; drop(v, k); } });
  // soltar no fim de um despejo é o normal: devolve a vasilha sem aviso de lugar errado
  L.zone({ quiet: true, station: 'left', at: () => { const d = held?.dst; return d ? [d.x, 0.9, d.z] : [0, -50, 0]; }, r: 1.8, accepts: i => mine(i) && !!held.dst, onDrop: () => false });
  const empty = v => { v.undo = null; v.st.mix = Q.newMix(); v.fresh = 1; v.chunks = ''; v.surf.clear(); v.surf.mesh.visible = false; v.balls.count = v.blocks.count = 0; ctx.save.touch(); };
  function endPour() { pour.stop(); if (!flowed) return; const f = flowed; flowed = null; f.dst.done?.(f.g, held?.v); ctx.save.touch(); }
  function updateHeld(dt) {
    const v = held.v, m = v.st.mix, G = Q.total(m), p = ctx.nav.toLocal(held.box.position, 'left', W), hx = p.x, hz = p.z, bench = ctx.nav.station === 'left' && !ctx.nav.moving && ['bench', 'close'].includes(ctx.nav.view); let dst = null, bd = 9;
    if (bench && (G > 0.6 || held.pouring)) for (const t of L.pourTargets(v)) { if (t.key === 'pan' && ['cream', 'paste'].includes(held.item?.kind)) continue; const d = Math.hypot(hx - t.x, hz - t.z) - t.R; if (d < 0.3 && d < bd) { bd = d; dst = t; } }
    { const sp = Math.hypot(hx - (held.lx ?? hx), hz - (held.lz ?? hz)) / Math.max(dt, 0.004); held.lx = hx; held.lz = hz; held.sp = (held.sp || 0) + (sp - (held.sp || 0)) * Math.min(1, dt * 10); if (dst && !held.pouring && held.sp > 1.6) dst = null; }      // só de passagem não despeja
    held.dst = dst; const want = dst ? clamp((0.3 - bd) / 0.75) : 0; tilt += (want - tilt) * Math.min(1, dt * 5); const side = dst ? (dst.x > hx - 0.05 && dst.x > -0.5 ? 1 : dst.x < hx ? -1 : 1) : held.side || 1; if (tilt < 0.05) held.side = side; const sd = held.side;
    const ang = -sd * tilt * lerp(1.95, 0.95, clamp(Q.volume(m) / v.tab.max)), up = dst ? dst.y + 0.55 : 0; v.tilt.rotation.z = ang; const lift = bench ? lerp(0.35, Math.max(0.35, up - 0.9 + v.R * 0.55), clamp(tilt * 2.5)) : 0;
    v.tilt.position.set(dst || tilt > 0.05 ? -sd * v.R * 0.95 * Math.min(1, tilt * 1.6) : 0, lift, 0); if (dst) { const k = clamp(tilt * 1.3); v.tilt.position.x += (dst.x - hx) * k; v.tilt.position.z += (dst.z - hz) * k; }
    if (dst && tilt > 0.3 && G > 0.6) {
      v.tilt.updateWorldMatrix(true, false); lipA.set(sd * (v.R + 0.05), v.H + 0.02, 0); v.tilt.localToWorld(lipA); ctx.nav.toLocal(lipA, 'left', lipA); lipB.set(lerp(lipA.x, dst.x, 0.35), dst.top(), dst.z); const vis = v.visc, room = dst.room();
      let flow = (tilt - 0.3) / 0.7, rate = flow * (230 - vis * 110) * (G < 40 ? 0.7 : 1); if (dst.want) { const left = dst.want - dst.have(); if (left > 0) rate *= clamp(left / (dst.want * 0.14), 0.12, 1); else rate *= 0.1; } if (room < 0.004) rate = 0;
      if (rate > 0) { const landed = pour.run(lipA, lipB, { rgb: v.color, thickness: vis, flow: rate / 160 }, dt); held.pouring = true; if (landed) { const q = Math.min(G, rate * dt), o = Q.split(m, q); dst.take(o, lipB.x, lipB.z, v.color, vis); if (flowed && flowed.dst.key !== dst.key) endPour(); flowed ||= { dst, g: 0 }; flowed.g += q; flowed.dst = dst; v.surf.wake(0.5); L.readout.pour?.(dst); } if (Q.total(m) < 1.2) { empty(v); pour.stop(); held.pouring = false; if (v.item) { ctx.store.take(v.item); v.item = null; } } }
      else pour.stop();
    } else { held.pouring = false; if (flowed || tilt < 0.25) { if (flowed) endPour(); else pour.stop(); } }
  }

  // ---------- conteúdo
  const free0 = v => v.tab.max * 0.97 - Q.volume(v.st.mix);
  function add(v, id, gr, x, z, o = {}) { const f = INGREDIENTS[id].form, dry = Q.isDry(v.st.mix) || false; if (free0(v) < 0.004) return false; if (v.item) unitem(v); Q.addIng(v.st.mix, id, gr, o); const c = Q.colorOf(id), lx = x - v.group.position.x, lz = z - v.group.position.z, pw = f === 'powder' || f === 'crystal' || f === 'grain'; if (v.fresh) { v.surf.fill(c); v.fresh = 0; v.surf.mesh.visible = true; } v.surf.drop(clamp(lx, -v.R * 0.6, v.R * 0.6), clamp(lz, -v.R * 0.6, v.R * 0.6), pw ? 0.34 : 0.26, c, pw ? Math.min(0.9, gr * 0.25) : Math.min(0.7, gr * 0.12), pw ? Math.min(0.03, gr * 0.0016) : 0, pw && !dry ? 0.05 : Math.min(0.5, gr * 0.05)); v.still = 0; L.focus = v; return true; }
  // desfazer: guarda a vasilha como estava antes do último ingrediente, enquanto ele ainda não foi misturado
  const snap = (v, id) => { v.undo = { id, mix: structuredClone(v.st.mix) }; delete v.undo.mix.done; }, canUndo = v => !!v.undo && Q.total(v.st.mix) > Q.total(v.undo.mix) + 0.2;
  function undo(v) { if (!canUndo(v)) return; const u = v.undo; L.tools.dropLoad(v); if (v.item) unitem(v); if (Q.total(u.mix) < 0.6) empty(v); else { v.st.mix = u.mix; v.undo = null; v.surf.fill(Q.color(u.mix)); v.surf.wake(1); } L.focus = v; L.dirtyLabels = true; ctx.audio.play('pop', { vol: 0.5 }); ctx.say('left.undone', { vars: { n: ctx.nm(INGREDIENTS[u.id]) }, sec: 2.2 }); ctx.save.touch(); }
  const menu = v => openMenu(L, { at: v.group, title: 'left.m.vessel', items: [{ id: 'point', label: ctx.t('left.m.point'), icon: ICON.spoon }, { id: 'undo', label: ctx.t('left.m.undo'), icon: ICON.undo, locked: !canUndo(v), hint: canUndo(v) ? ctx.nm(INGREDIENTS[v.undo.id]) : ctx.t('left.m.noundo') }, { id: 'scrap', label: ctx.t('left.m.scrap'), icon: ICON.bin }], onPick(k) { if (k === 'point') hint(v); else if (k === 'undo') undo(v); else return ask(L, v.group, () => { if (v.item) unitem(v); L.tools.dropLoad(v); empty(v); L.dirtyLabels = true; ctx.audio.play('splat'); ctx.say('left.scrap'); }); } });
  function receive(v, o, x, z, c, vis) { v.undo = null; if (v.item) unitem(v); const e = !Q.total(v.st.mix); Q.join(v.st.mix, o); if (e || v.fresh) { v.surf.fill(c); v.fresh = 0; v.surf.mesh.visible = true; } v.surf.drop(x - v.group.position.x, z - v.group.position.z, 0.24, c, 0.6, vis > 0.4 ? 0.012 : 0, vis > 0.4 ? 0 : 0.35); }
  const unitem = v => { const i = v.item; v.item = null; v.st.mix.done = null; if (i && ctx.store.get(i.id)) ctx.store.take(i); };
  // utensílio mexendo: posição local, velocidade em unid/s
  function stir(v, x, z, vx, vz, pw, kind, w, dt) { const m = v.st.mix; if (Q.total(m) < 3) return; Q.agitate(m, dt, pw, kind); v.stir = 1; v.agit = Math.min(3, (v.agit || 0) + dt); if (v.undo && v.agit > 0.7) v.undo = null; v.surf.stir(x - v.group.position.x, z - v.group.position.z, vx, vz, w, v.visc, dt, v.color, pw * (kind === 'fold' ? 1.1 : 1.6) * (0.25 + m.homog)); v.kind = kind; v.still = 0; }
  function chunks(v) {
    const m = v.st.mix; let a = 0, b = 0, key = ''; const soft = clamp((0.8 - m.homog) * 3); for (const id in m.ing) { const q = INGREDIENTS[id], fat = q.form === 'solid', egg = id === 'eggs' || id === 'yolks', fr = q.form === 'fruit' && id !== 'lemon' && id !== 'passion'; if (!(fat || egg || fr)) continue; const n = Math.min(7, Math.ceil(m.ing[id] / (egg ? (id === 'eggs' ? 50 : 17) : 34))), size = egg ? soft : fat ? Math.max(0, 1 - m.melt) * (!id.endsWith('choc') ? clamp((0.9 - m.homog) * 3) : 1) : m.maxT > 98 ? 0.55 : 1; if (size > 0.05) for (let i = 0; i < n; i++) { if ((egg || fr ? a : b) >= 18) break; const h = id.length * 1.7 + i * 2.399 + v.surf.spin * 0.05 + (v.turn || 0), r = v.surf.radius * (0.18 + 0.52 * ((i * 0.618 + id.charCodeAt(0) * 0.13) % 1)), x = Math.cos(h) * r, z = Math.sin(h) * r, S = size * (egg ? 0.13 : fat ? 0.17 : id === 'strawberry' ? 0.15 : 0.09); dummy.position.set(x, v.surf.height(x, z) + S * (egg ? 0.12 : 0.18), z); dummy.rotation.set(fat ? h : 0, h * 3, fat ? h * 2 : 0); dummy.scale.set(S * 1.1, S * (egg ? 0.62 : 1), S * 1.05); dummy.updateMatrix(); const t = egg || fr ? v.balls : v.blocks, k = egg || fr ? a++ : b++; t.setMatrixAt(k, dummy.matrix); t.setColorAt(k, tint.set(egg ? '#f7a30f' : q.color)); } key += id; }
    v.balls.count = a; v.blocks.count = b; if (a) { v.balls.instanceMatrix.needsUpdate = true; v.balls.instanceColor.needsUpdate = true; } if (b) { v.blocks.instanceMatrix.needsUpdate = true; v.blocks.instanceColor.needsUpdate = true; } void key;
  }
  // ---------- ponto certo, nota, item
  function sync(v, tell) { const m = v.st.mix, i = v.item; if (!i) return null; const c = Q.color(m, rgb), P = CREAMS[i.type]; Object.assign(i, { g: Math.round(Q.total(m)), temp: Math.round(m.T * 10) / 10, visc: +Q.visc(m).toFixed(3), air: +clamp(m.air).toFixed(3), color: Q.toHex(c), mix: structuredClone(m) }); delete i.mix.done; if (i.kind === 'cream') { i.gloss = +clamp((P?.gloss ?? 0.4) * (1 - m.burn) + (m.temper === 2 ? 0.1 : 0)).toFixed(2); } if (tell) ctx.store.change(i, {}); return i; }
  function flavor(m) { for (const k of ['cocoa', 'darkchoc', 'milkchoc']) if (m.ing[k] > 5) return 'chocolate'; for (const k of ['strawberry', 'raspberry', 'cherry', 'passion', 'lemon', 'honey', 'coconut', 'carrot', 'walnuts', 'almondflour', 'rosewater', 'cinnamon']) if (m.ing[k] > 3) return k; return 'vanilla'; }
  function check(v) {
    const m = v.st.mix, id = Q.identify(m, L.parts(), (kind, k, c) => ctx.progress.has({ layer: 'batter', cream: 'cream', paste: 'paste' }[kind] + '.' + k) || c.era <= ctx.progress.era); v.id0 = id; if (!id) return; const a = Q.assess(m, id); v.as = a;
    if (!a.ready || (m.done && m.done.type === id.type)) { if (m.done && v.item) { m.done.q = a.q; v.item.q = +a.q.toFixed(3); } return; }
    if (v.still < 0.35 && id.kind !== 'layer') { if (v.st.site === 'mixer' && !v.tip && a.q > 0.85) { v.tip = 1; ctx.audio.play('ding', { vol: 0.5 }); ctx.say('left.mixerStop', { sec: 5 }); } return; } v.tip = 0; if (id.kind !== 'layer' && v.st.site === 'hob' && ['caramel', 'jam', 'brigadeiro', 'dulce'].includes(id.type) && v.still < 0.6) return;
    if (v.item) unitem(v); m.done = { type: id.type, kind: id.kind, q: a.q, part: id.part?.id }; m.pid = 'm' + Math.random().toString(36).slice(2, 8); const name = ctx.nm({ layer: BATTERS, cream: CREAMS, paste: PASTES }[id.kind][id.type]), t = id.type;
    if (id.kind === 'cream') v.item = makeCream({ type: t, flavor: flavor(m), slot: 'v:' + v.id, q: +a.q.toFixed(3) }); else if (id.kind === 'paste') v.item = makePaste({ type: t, place: 'left', slot: 'v:' + v.id, elastic: PASTES[t].elastic, dry: 0, q: +a.q.toFixed(3) }); if (v.item) { sync(v); ctx.store.add(v.item); }
    if (id.part) L.partDone(id.part); ctx.events.emit('mix:done', { kind: id.kind, type: t, q: a.q, item: v.item || undefined });
    const tech = id.kind === 'layer' ? (v.kind === 'fold' ? 'fold' : 'mix') : ['ganache', 'buttercream', 'swissmeringue', 'creamcheese', 'mousse', 'mirror'].includes(t) ? 'emulsify' : ['whipped', 'meringue', 'royal'].includes(t) ? 'whip' : t === 'caramel' ? 'caramel' : 'mix'; ctx.tech(tech, id.kind === 'layer' ? clamp(1 - Math.max(0, m.gluten - 0.2) * 2.2 - m.lump * 0.6 - (BATTERS[t].air === 'egg' ? Math.max(0, 0.72 - m.air) : 0)) : a.q, { type: t });
    ctx.audio.play(a.q > 0.85 ? 'perfect' : 'good'); W.copy(v.group.position); W.y += v.H; ctx.fx.burst('sparkle', ctx.nav.toWorld(W, 'left'), 14, { spread: v.R }); ctx.say(id.kind === 'layer' ? 'left.batterDone' : id.kind === 'paste' ? 'left.pasteDone' : 'left.creamDone', { vars: { n: name }, sec: 3.4 }); L.dirtyLabels = true; ctx.save.touch();
  }
  function hint(v) { const m = v.st.mix; if (Q.total(m) < 10) return; check(v); if (!v.id0 || !v.as) return; const n = ctx.nm({ layer: BATTERS, cream: CREAMS, paste: PASTES }[v.id0.kind][v.id0.type]); if (m.done) ctx.say(v.id0.kind === 'layer' ? 'left.batterDone' : v.id0.kind === 'paste' ? 'left.pasteDone' : 'left.creamDone', { vars: { n } }); else ctx.say('left.miss.' + v.as.miss[0], { vars: { n } }); }
  function updateOne(v, dt, vis) {
    const m = v.st.mix, G = Q.total(m); if (v !== held?.v && v.st.site !== 'hob' && G) Q.heat(m, dt, 0, { stir: v.stir, cool: v.st.site === 'mixer' ? 0.35 : 1 });
    if (v.agit && m.air > 0.88 && !v.pk && Q.foamCap(m) > 0.3 && Q.flourOf(m) < 1) { v.pk = 1; ctx.audio.play('ding', { vol: 0.4 }); ctx.say((m.ing.butter || 0) + (m.ing.cream || 0) > G * 0.15 ? 'left.fluffy' : 'left.peaks'); } if (m.air < 0.6) v.pk = 0;
    if (!m.wT && m.air > 0.93 && Q.foamCap(m) > 0.3 && Q.flourOf(m) < G * 0.03) { m.wT = 1; m.air0 = m.air; ctx.tech('whip', clamp(1 - m.over)); } if (m.air < 0.6) m.wT = 0;      // no ponto com a batedeira ainda ligada
    v.stir *= Math.exp(-dt * 6); v.still += dt; if (G < 0.6) { if (v.surf.mesh.visible) { v.surf.mesh.visible = false; v.balls.count = v.blocks.count = 0; } v.steam.rate = 0; return; }
    if (v.still > 0.55 && v.agit) { v.agit = 0; const grew = m.air - (m.air0 || 0); if (grew > 0.22 && Q.flourOf(m) < G * 0.03 && Q.foamCap(m) > 0.3) { m.air0 = m.air; ctx.tech('whip', clamp(1 - Math.abs(m.air - 0.97) * 1.9 - m.over)); if (m.over > 0.25) ctx.say('left.over'); else if (m.air > 0.85) ctx.say((m.ing.butter || 0) + (m.ing.cream || 0) > G * 0.15 ? 'left.fluffy' : 'left.peaks'); } ctx.save.touch(); } if (m.air < (m.air0 || 0) - 0.3) m.air0 = m.air;
    if (Q.chocOf(m) + (m.ing.butter || 0) > G * 0.25 && m.melt > 0.96 && !m.mT && m.maxT > 28 && Q.comp(m).f) { m.mT = 1; if (v.st.site === 'hob' || v.st.site === 'micro') ctx.tech('melt', clamp(1 - m.burn * 1.5 - Math.max(0, m.maxT - 55) / 60)); } if (m.melt < 0.7) m.mT = 0;
    if (m.temper === 1 && m.T < 28.5 && v.stir > 0.2) m.temper = 2; if (m.temper === 2 && !m.tT && m.T > 29.5 && m.T < 33) { m.tT = 1; ctx.tech('temper', 1); ctx.say('left.temper'); }
    v.chk -= dt; if (v.chk <= 0) { v.chk = 0.35; check(v); if (v.item) sync(v); }
    if (!vis) { v.steam.rate = 0; return; } v.visc = Q.visc(m); Q.color(m, v.color); const vol = Q.volume(m), y = v.tab.at(vol) + 0.03; v.surf.fit(y, v.rad(Math.min(v.H, y))); v.surf.mesh.visible = true; if (v.fresh) { v.fresh = 0; v.surf.fill(v.color); } if (m.homog > 0.9 || (m.T > 90 && m.maxT > 95)) { v.surf.blend(v.color, dt * 2.5); if (m.car > 0) v.surf.wake(0.1); }
    const dry = m.car > 0.01 ? 0 : 1 - m.homog, pw = clamp(Q.comp(m).g ? ['powder', 'crystal', 'grain'].reduce((a, f) => a + Object.keys(m.ing).reduce((b, i) => b + (INGREDIENTS[i].form === f ? m.ing[i] : 0), 0), 0) / G * dry * 1.6 : 0) + (Q.isDry(m) ? 1 : 0) + m.lump * 0.25 + m.over * 0.6 + m.curd * 0.7, foam = clamp(m.air * Q.foamCap(m)); v.mat.roughness = lerp(lerp(0.12 + v.visc * 0.22, 0.5, foam), 0.95, clamp(pw)); if ('clearcoat' in v.mat) v.mat.clearcoat = clamp(0.75 - foam * 0.6 - pw); v.mat.transparent = false;
    v.turn = (v.turn || 0) + v.surf.spin * dt * 0.4; const was = v.surf.awake > 0; v.surf.update(dt, v.visc, clamp(pw)); if (was || v.boil) chunks(v); v.steam.rate = m.T > 48 ? (m.T - 45) * 0.11 : 0;
  }
  const targetOf = v => ({ key: v.id, x: v.group.position.x, z: v.group.position.z, y: v.group.position.y + v.H, R: v.R, top: () => v.group.position.y + v.surf.level + 0.01, room: () => free0(v), have: () => 0, take: (o, x, z, c, vis) => receive(v, o, x, z, c, vis), done() { L.focus = v; L.dirtyLabels = true; } });
  settle();
  return {
    release(v) { pour.stop(); flowed = null; held = null; tilt = 0; v.item = null; empty(v); goHome(v); },
    snap, undo, canUndo, all, hint, at, add, stir, empty, settle, place, sync, unitem, room: free0, receive, targetOf, protoFrom(item) { return item.mix ? structuredClone(item.mix) : Q.protoMix(item.type, item.g); }, get held() { return held; }, isHeld: v => held?.v === v,
    benchAt(x, z, pad = 0.1, no) { let b = null, bd = 9; for (const v of Object.values(all)) { if (v === held?.v || v === no || SITES[v.st.site].view !== 'bench' || v.st.site === 'mixer') continue; const d = Math.hypot(x - v.group.position.x, z - v.group.position.z) - v.R; if (d < pad && d < bd) { bd = d; b = v; } } return b; },
    rebuild() { for (const v of Object.values(all)) shell(v); if (!held) settle(); },
    restore() { for (const v of Object.values(all)) { v.item = ctx.store.list(null, 'left').find(i => i.slot === 'v:' + v.id) || null; if (v.item && !Q.total(v.st.mix)) { ctx.store.take(v.item); v.item = null; } } },
    update(dt, vis) { for (const v of Object.values(all)) updateOne(v, dt, vis || held?.v === v); if (held) updateHeld(dt); }
  };
}
