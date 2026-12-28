import * as THREE from 'three';
import { INGREDIENTS } from '../data/catalog.js';
import * as Q from './chem.js';
import { PROTO } from './protos.js';
// Ajudas ao segurar qualquer coisa: anéis nos destinos possíveis, encaixe por ímã, etiqueta com a meta e o progresso, e o motivo curto quando não dá.
const { clamp } = Q, V3 = THREE.Vector3, MAX = 12, GOLD = '#ffb52e', GO = '#54d06a', POUR = '#5cc3ff', BIN = '#ff6a55';
export function createAids(L) {
  const { ctx, g } = L, flat = o => { const m = new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, ...o }); return m; };
  const mk = (geo, mat, order) => { geo.rotateX(-Math.PI / 2); const m = new THREE.InstancedMesh(geo, mat, MAX); m.count = 0; m.visible = false; m.frustumCulled = false; m.renderOrder = order; m.raycast = () => {}; m.setColorAt(0, new THREE.Color('#fff')); g.add(m); return m; };
  const ring = mk(new THREE.RingGeometry(0.9, 1, 40), flat({ opacity: 0.9 }), 20), disc = mk(new THREE.CircleGeometry(0.88, 32), flat({ opacity: 0.3 }), 19);
  const dm = new THREE.Object3D(), col = new THREE.Color(), W = new V3(), P = new V3(), finger = { px: 0, py: 0 }; let marks = [], near = null, tagT = 0, key = '';
  ctx.renderer.domElement.addEventListener('pointermove', e => { const r = ctx.renderer.domElement.getBoundingClientRect(); finger.px = e.clientX - r.left; finger.py = e.clientY - r.top; }, { passive: true });
  ctx.renderer.domElement.addEventListener('pointerdown', e => { const r = ctx.renderer.domElement.getBoundingClientRect(); finger.px = e.clientX - r.left; finger.py = e.clientY - r.top; }, { passive: true });
  // etiqueta: um círculo que se completa e duas linhas curtas
  const cv = document.createElement('canvas'); cv.width = 384; cv.height = 120; const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, sizeAttenuation: true })); tag.renderOrder = 61; tag.visible = false; tag.raycast = () => {}; tag.center.set(0.5, 0); g.add(tag);
  function drawTag(t) {
    const ink = { go: '#2f8a43', warn: '#c4481f', on: '#a8651a' }[t.tone] || '#a8651a', arc = t.k != null, x0 = arc ? 104 : 26; c.clearRect(0, 0, 384, 120); const fit = (s, px, b) => { do c.font = `${b} ${px}px Georgia, serif`; while (c.measureText(s).width > 384 - x0 - 26 && --px > 20); return c.measureText(s).width; };
    const w1 = fit(t.big, 46, 700), w2 = t.small ? fit(t.small, 29, 600) : 0, w = Math.min(384, x0 + Math.max(w1, w2) + 28), ox = (384 - w) / 2; c.fillStyle = 'rgba(255,249,236,.96)'; c.strokeStyle = ink; c.lineWidth = 4; c.beginPath(); c.roundRect(ox + 3, 6, w - 6, 108, 34); c.fill(); c.stroke();
    if (arc) { c.lineWidth = 13; c.strokeStyle = '#e4d5bb'; c.beginPath(); c.arc(ox + 58, 60, 32, 0, 7); c.stroke(); c.strokeStyle = ink; c.lineCap = 'round'; c.beginPath(); c.arc(ox + 58, 60, 32, -1.571, -1.571 + 6.283 * clamp(t.k)); if (t.k > 0.005) c.stroke(); if (t.tone === 'go') { c.lineWidth = 8; c.beginPath(); c.moveTo(ox + 45, 61); c.lineTo(ox + 55, 71); c.lineTo(ox + 72, 50); c.stroke(); } }
    c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = ink; fit(t.big, 46, 700); c.fillText(t.big, ox + x0, t.small ? 44 : 62); if (t.small) { c.fillStyle = '#4a3324'; fit(t.small, 29, 600); c.fillText(t.small, ox + x0, 86); } tx.needsUpdate = true;
  }
  const grams = v => v < 10 ? v.toFixed(1) : String(Math.round(v)), mmss = t => (t / 60 | 0) + ':' + String(Math.max(0, t) % 60 | 0).padStart(2, '0');
  const above = (v, up = 0.35) => P.set(v.group.position.x, v.group.position.y + v.H + up, v.group.position.z);
  // quanto falta para o ponto: mistura, ar, calor ou caramelo, o que estiver mais atrasado
  function point(v) {
    const m = v.st.mix, id = v.id0, p = id && PROTO[id.type]; if (Q.total(m) < 5) return null; if (Q.foamCap(m) > 0.3 && Q.flourOf(m) < Q.total(m) * 0.03 && !p?.air && !p?.T) return { k: m.air / 0.93, w: 'whip' };
    const l = [{ k: m.homog / 0.93, w: 'mix' }]; if (id && id.kind !== 'layer' && p) { if (p.air) l.push({ k: m.air / p.air[0], w: 'whip' }); if (p.T) l.push({ k: (m.maxT - 20) / (p.T - 21), w: 'heat' }); if (p.melt) l.push({ k: m.melt / p.melt, w: 'heat' }); if (p.car) l.push({ k: (m.maxT - 20) / 135 * 0.7 + clamp(m.car / (p.car[0] * 0.6 || 1)) * 0.3, w: 'heat' }); } return l.sort((a, b) => a.k - b.k)[0];
  }
  function tagOf() {
    const h = L.rack.held, vh = L.vessels.held, th = L.tools.held, bench = ctx.nav.view !== 'oven' && ctx.nav.view !== 'micro';
    if (h) { const v = h.v; if (!v) { P.copy(h.o.position); P.y += 1.25; return { big: ctx.nm(INGREDIENTS[h.id]), tone: 'on' }; } const have = (v.st.mix.ing[h.id] || 0) + (L.tools.sieveOn(v)?.[h.id] || 0), t = L.want(h.id, v)?.g; above(v, 1.75); return { k: t ? have / t : null, big: t ? grams(have) + ' / ' + grams(t) + ' g' : grams(have) + ' g', small: ctx.nm(INGREDIENTS[h.id]), tone: t && have > t * 1.08 ? 'warn' : t && have > t * 0.95 ? 'go' : 'on' }; }
    if (vh?.dst && bench) { const d = vh.dst; P.set(d.x, d.y + 1.7, d.z); if (d.key === 'pail') return { big: ctx.t('left.a.scrap'), small: grams(Q.total(vh.v.st.mix)) + ' g', tone: 'warn' }; if (d.room() < 0.004) return { big: ctx.t('left.a.full'), tone: 'warn' }; if (d.want) { const a = d.have(), k = a / d.want; return { k, big: grams(a) + ' / ' + grams(d.want) + ' g', tone: k > 1.08 ? 'warn' : k > 0.95 ? 'go' : 'on' }; } return { big: grams(Q.total(vh.v.st.mix)) + ' g', small: ctx.t('left.a.left'), tone: 'on' }; }
    if (ctx.carry.item) { if (near?.msg) { P.copy(near.p).setY(near.p.y + 1); return { big: ctx.t(near.msg), tone: 'warn' }; } return null; }
    if (ctx.nav.view === 'oven') { const b = L.oven.bakes().filter(t => !t.data.out).sort((a, q) => ctx.tasks.left(a) - ctx.tasks.left(q))[0]; if (!b) return null; const l = ctx.tasks.left(b), e = ctx.tasks.elapsed(b); L.oven.slotPos(b.data.slot, P); P.y -= b.data.slot % 4 > 1 || b.data.slot === 5 ? 1.05 : 1.3; P.z = 3.3; return { k: e / b.dur, big: l > 0 ? mmss(l) : ctx.t('left.a.done'), small: l > 0 ? ctx.t('left.a.bake') : undefined, tone: l > 0 ? 'on' : e - b.dur > 240 ? 'warn' : 'go' }; }
    if (!bench) return null; const mv = L.vessels.at('mixer'), hv = L.vessels.at('hob'), v = th?.v && th.t > 0.4 ? th.v : L.s.mixer && mv ? mv : L.s.hob > 0 && hv?.id0 && hv.id0.kind !== 'layer' ? hv : null; if (!v) return null; const p = point(v); if (!p) return null; const ok = v.as?.ready || p.k >= 1; above(v, v === mv ? 1.75 : th?.v === v ? 1.5 : 0.75); return { k: ok ? 1 : p.k, big: ok ? ctx.t('left.a.point') : Math.round(clamp(p.k) * 100) + '%', small: ok ? undefined : ctx.t('left.a.' + p.w), tone: v.st.mix.over > 0.25 || v.st.mix.burn > 0.2 ? 'warn' : ok ? 'go' : 'on' };
  }
  const add = (x, y, z, r, color, hot) => { if (marks.length < MAX) marks.push({ x, y, z, r, color, hot }); };
  function collect() {
    marks = []; near = null; const it = ctx.carry.item, h = L.rack.held, th = L.tools.held, sv = L.tools.sieve, all = Object.values(L.vessels.all).filter(v => !L.vessels.isHeld(v) && L.sites[v.st.site].view === 'bench' && v.st.site !== 'mixer'), rim = (v, color, hot) => add(v.group.position.x, v.group.position.y + v.H + 0.07, v.group.position.z, v.R + 0.12, color, hot);
    if (ctx.nav.station !== 'left' || ctx.nav.moving) return; const bench = ['bench', 'close'].includes(ctx.nav.view);
    if (h && bench) { for (const v of all) if (h.v === v || (v === L.focus || !L.parts().length) || all.length < 2) rim(v, h.v === v ? GO : GOLD, h.v === v); if (!h.v) add(h.o.position.x, 0.03, h.o.position.z, 0.24, '#6b4a30', true); return; }
    if (sv?.held && !sv.v) { for (const v of all) if (v.id !== 'dish') rim(v, GOLD, L.vessels.benchAt(sv.o.position.x, sv.o.position.z, 0) === v); return; }
    if (th && !th.v) { for (const v of all) if (Q.total(v.st.mix) > 3) rim(v, GOLD, false); return; }
    if (!it) return; const vh = L.vessels.held; if (vh && bench && Q.total(vh.v.st.mix) > 0.6) for (const t of L.pourTargets(vh.v)) { if (t.key === 'pan' && ['cream', 'paste'].includes(it.kind)) continue; add(t.x, t.y + 0.08, t.z, t.R + 0.12, t.key === 'pail' ? BIN : POUR, vh.dst === t || vh.dst?.key === t.key); }
    let bd = 74; for (const z of L.zones) { if (z.view && z.view !== ctx.nav.view) continue; const a = typeof z.at === 'function' ? z.at() : z.at; if (z.quiet) continue; if (z.accepts(it)) { const l = z.spots?.(it) || [{ x: a[0], y: a[1] - 0.86, z: a[2], r: 0.7 }]; for (const m of l) add(m.x, m.y, m.z, m.r, z.bin ? BIN : GOLD, over === z && (l.length < 2 || m.hot)); } else if (z.why) { const s = ctx.input.screen(ctx.nav.toWorld(P.set(a[0], a[1] - 0.5, a[2]), 'left', W)), d = Math.hypot(s.x - finger.px, s.y - finger.py); if (d < bd) { const msg = z.why(it); if (msg) { bd = d; near = { msg, p: new V3(...a) }; } } } }
  }
  let fly = [], over = null, said = null; ctx.events.on('carry:over', ({ zone }) => { if (zone && L.zones.includes(zone) && zone !== over) ctx.buzz(8); over = zone; }); ctx.events.on('carry:drop', () => { over = null; }); ctx.events.on('carry:cancel', () => { over = null; if (said) ctx.say(said, { sec: 2.2 }); said = null; });
  // ímã: perto do lugar certo o objeto se assenta sozinho sobre ele
  function magnet(dt) { const o = ctx.carry.object; if (!o || !over || ctx.nav.moving || !L.zones.includes(over) || over.bin || L.vessels.held?.dst) return; const m = marks.filter(q => q.hot && q.color === GOLD)[0]; if (!m) return; ctx.nav.toWorld(P.set(m.x, m.y + 0.3, m.z + (ctx.nav.view === 'oven' ? 1.5 : 0)), 'left', W); o.position.lerp(W, 1 - Math.exp(-dt * 26)); }
  return {
    // devolve um objeto ao lugar com um deslize curto, em vez de um salto
    glide(o, from) { const home = o.position.clone(); if (from.distanceTo(home) < 0.15) return; const f = fly.find(q => q.o === o) || (fly.push({ o }), fly[fly.length - 1]); Object.assign(f, { home, from: from.clone(), t: 0 }); o.position.copy(from); }, still(o) { fly = fly.filter(q => q.o !== o); },
    finger, get marks() { return marks; }, point,
    update(dt, vis) {
      const act = vis && (ctx.carry.item || L.rack.held || L.tools.held || L.tools.sieve?.held); if (act) collect(); else { marks = []; near = null; } said = ctx.carry.item && near ? near.msg : null; if (act) magnet(dt);
      for (const f of [...fly]) { f.t += dt / 0.26; const k = Math.min(1, f.t), q = 1 - (1 - k) ** 3; f.o.position.lerpVectors(f.from, f.home, q); f.o.position.y += Math.sin(k * Math.PI) * 0.25; if (k >= 1) { f.o.position.copy(f.home); fly = fly.filter(z => z !== f); } }
      const pulse = 0.5 + 0.5 * Math.sin(L.time * 6); let nd = 0; ring.count = marks.length; ring.visible = marks.length > 0; marks.forEach((m, i) => { dm.position.set(m.x, m.y, m.z); dm.scale.setScalar(m.r * (m.hot ? 1 : 1 + pulse * 0.05)); dm.updateMatrix(); ring.setMatrixAt(i, dm.matrix); ring.setColorAt(i, col.set(m.color)); if (m.hot) { disc.setMatrixAt(nd, dm.matrix); disc.setColorAt(nd++, col.set(m.color)); } }); if (marks.length) { ring.instanceMatrix.needsUpdate = true; ring.instanceColor.needsUpdate = true; ring.material.opacity = 0.6 + pulse * 0.35; } disc.count = nd; disc.visible = nd > 0; if (nd) { disc.instanceMatrix.needsUpdate = true; disc.instanceColor.needsUpdate = true; }
      const t = vis && !ctx.nav.moving && !ctx.menu?.isOpen ? tagOf() : null; tag.visible = !!t; if (!t) { key = ''; return; }
      const H = ctx.stage.size.h, w = ctx.stage.size.w, px = w > 800 ? 214 : Math.min(164, w * 0.42), d = ctx.nav.toWorld(P, 'left', W).distanceTo(ctx.camera.position), u = 2 * d * Math.tan(ctx.camera.fov * Math.PI / 360) / H; tag.scale.set(px * u, px * u * 120 / 384, 1);
      { const s = ctx.input.screen(W), hw = px / 2 + 6, x = clamp(s.x, hw, w - hw), y = clamp(s.y, px * 0.32 + 52, H - 20); if (x !== s.x || y !== s.y) { const dir = ctx.input.rayAt(x, y); W.copy(dir.origin).addScaledVector(dir.direction, d); ctx.nav.toLocal(W, 'left', P); } } tag.position.copy(P);
      const k = [t.big, t.small, t.tone, t.k == null ? '' : Math.round(t.k * 60)].join(); tagT += dt; if (k !== key && (tagT > 0.08 || !key)) { tagT = 0; key = k; drawTag(t); }
    }
  };
}
