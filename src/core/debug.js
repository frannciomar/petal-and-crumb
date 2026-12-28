import * as THREE from 'three';
import { makeLayer, makeCream, makePaste, makeAdorn } from './items.js';
import { newTier } from './cake.js';
import { BATTERS, CREAMS, PASTES, ADORNS } from '../data/catalog.js';
// Parâmetros de URL (ver CONTRACT.md). Só leem o endereço; sem eles o jogo é o normal.
export function readParams() { const q = new URLSearchParams(location.search), n = k => q.has(k) && q.get(k) !== '' && isFinite(q.get(k)) ? +q.get(k) : null;
  return { debug: q.has('debug'), st: q.get('st'), view: q.get('view'), speed: Math.max(1, n('speed') ?? 1), q: q.get('q'), lang: q.get('lang'), mode: q.get('mode'), era: n('era'), all: q.get('unlock') === 'all', reset: q.has('reset'), nosave: q.has('nosave'), seed: q.get('seed'), only: q.get('only') }; }
export function createDebug(ctx) {
  const mk = { layer: (t = 'genoise', o) => makeLayer({ type: t, color: BATTERS[t]?.color, h: BATTERS[t]?.h, ...o }), cream: (t = 'buttercream', o) => makeCream({ type: t, color: CREAMS[t]?.color, gloss: CREAMS[t]?.gloss, ...o }), paste: (t = 'fondant', o) => makePaste({ type: t, color: PASTES[t]?.color, ...o }), adorn: (t = 'rose', o) => makeAdorn({ type: ADORNS[t] ? t : 'custom', ...o }) };
  const D = {
    // PC.debug.give('layer', 'chocolate', { place: 'center' })
    give: (kind, type, o) => ctx.store.add(mk[kind](type, o)),
    seed(what) { if (what === 'items' || what === 'all') { for (const t of ['genoise', 'genoise', 'chocolate']) D.give('layer', t, { place: 'center' }); for (const t of ['buttercream', 'ganache', 'mirror']) D.give('cream', t, { place: 'center' }); for (const t of ['fondant', 'gumpaste']) D.give('paste', t); for (const t of ['rose', 'daisy', 'leaf']) D.give('adorn', t, { place: 'center' }); }
      if (what === 'cake' || what === 'all') { const L = t => ({ item: mk.layer(t), h: 0.45, soak: 0.4, off: [0, 0], fill: { type: 'buttercream', color: CREAMS.buttercream.color, flavor: 'vanilla', th: 0.08, even: 0.9 } }); const t = newTier({ layers: [L('genoise'), L('genoise'), L('genoise')] }); t.layers[2].fill = null; ctx.cake.reset({ tiers: [t] }); } },
    skip: () => ctx.tasks.skip({ force: true }), go: (s, v) => ctx.nav.go(s, v),
    step(sec = 1, dt = 1 / 60) { for (let t = 0; t < sec; t += dt) ctx.tick(dt); ctx.draw(0); },            // avança sem requestAnimationFrame (aba oculta)
    log(on = true) { D._off?.(); if (on) D._off = ctx.events.on('*', (n, d) => console.log('[' + n + ']', d)); },
    // toque sintético em um ponto LOCAL da estação: tap([0,0,1]) ; drag([[...],[...]])
    tap(p, st) { return D.drag([p], st); },
    drag(path, st = ctx.nav.station, { steps = 12, id = 77 } = {}) { const cv = ctx.renderer.domElement, r = cv.getBoundingClientRect(), at = p => { const s = ctx.input.screen(ctx.stations[st].localToWorld(new THREE.Vector3(...p))); return { clientX: s.x + r.left, clientY: s.y + r.top }; }, fire = (t, a) => cv.dispatchEvent(new PointerEvent(t, { ...a, pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true })); let a = at(path[0]); fire('pointerdown', a); ctx.tick(1 / 60); for (let i = 1; i < path.length; i++) for (let k = 1; k <= steps; k++) { const A = path[i - 1], B = path[i], f = k / steps; a = at([0, 1, 2].map(j => A[j] + (B[j] - A[j]) * f)); fire('pointermove', a); ctx.tick(1 / 60); } fire('pointerup', a); ctx.draw(0); }
  };
  return D;
}
export function createStats(ctx) { const el = document.createElement('div'); el.style.cssText = 'position:absolute;left:6px;top:6px;font:12px/1.4 ui-monospace,monospace;color:#fff;text-shadow:0 0 3px #000;white-space:pre'; document.getElementById('ui').append(el); let t = 0, n = 0; const i = ctx.renderer.info; i.autoReset = false; return { update(raw) { t += raw; n++; if (t >= 0.5) { el.textContent = `${Math.round(n / t)} fps  ${ctx.settings.quality}\n${Math.round(i.render.calls / n)} draws  ${(i.render.triangles / n / 1000).toFixed(0)}k tri\n${ctx.nav.station}/${ctx.nav.view}  itens ${ctx.store.list().length}  tarefas ${ctx.tasks.list().length}`; t = n = 0; i.reset(); } } }; }
