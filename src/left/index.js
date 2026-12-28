import * as THREE from 'three';
import '../i18n/left.js';
import { BATTERS, CREAMS, PASTES, INGREDIENTS } from '../data/catalog.js';
import * as Q from './chem.js';
import { PROTO } from './protos.js';
import { createLayerBuilder } from './layer.js';
import { createVessels, SITES } from './vessels.js';
import { createRack } from './rack.js';
import { createTools } from './tools.js';
import { createScale } from './scale.js';
import { createStove, createMixer } from './stove.js';
import { createPans } from './pans.js';
import { createOven } from './oven.js';
import { createCooling } from './cooling.js';
import { createMicro } from './micro.js';
import { defineSounds } from './sounds.js';
import { createKit } from './kit.js';
import { setDetail } from './geo.js';
import { createAids } from './aids.js';
import { layout, isWide } from './layout.js';
// Estação esquerda: ingredientes, balança, vasilhas, fogareiro, batedeira, fôrmas, forno, micro-ondas e resfriamento.
export async function create(ctx) {
  const g = new THREE.Group(); g.name = 'left-kitchen'; ctx.stations.left.add(g); defineSounds(ctx.audio);
  const s = ctx.save.slice('left', { v: {}, done: {}, job: null }), DEF = { layer: BATTERS, cream: CREAMS, paste: PASTES }, layers = createLayerBuilder(ctx); ctx.build.layer = layers.build;
  let rebuild = 0, partKey = '', lt = 0; layout.apply(isWide(ctx.camera.aspect)); setDetail(ctx.settings.quality === 'low');
  const L = {
    ctx, g, s, M: ctx.mats, K: createKit(ctx, g), layers, sites: SITES, zones: [], zone(z) { L.zones.push(z); z.spots = z.mark; z.mark = z.magnet = false;  return ctx.carry.zone(z); }, time: 0, focus: null, dirtyLabels: false, get low() { return ctx.settings.quality === 'low'; },
    refresh() { rebuild = Math.max(rebuild, 0.02) }, glass: p => ctx.mats.make({ color: '#dce8ea', roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.6, ...p, transmission: 0 }), // sem passe de transmissão: ele desenharia a cozinha duas vezes
    def: (kind, type) => DEF[kind]?.[type], proto: k => PROTO[k]?.ing, readout: null,
    parts: () => (ctx.job?.recipe?.parts || []).filter(p => p.ing && DEF[p.kind]?.[p.type]),
    isDone: p => s.job === ctx.job?.recipe?.id && !!s.done[p.id], partDone(p) { s.done[p.id] = (s.done[p.id] || 0) + 1; ctx.save.touch(); },
    // parte da receita que a vasilha está seguindo
    part(v = L.focus) {
      const ps = L.parts(); if (!ps.length) return null; const next = ps.find(p => p.id === ctx.job.stepDef?.part) || ps.find(p => !L.isDone(p)) || ps[0], m = v?.st.mix, G = m ? Q.total(m) : 0; if (G < 1 || (m.done?.part && L.isDone(ps.find(p => p.id === m.done.part) || {}) && v !== L.rackTarget)) return G < 1 ? next : ps.find(p => p.id === m.done.part) || next;
      let b = null, bs = -1; for (const p of ps) { const w = Q.ingMap(p.ing); let k = 0; for (const i in m.ing) if (w[i]) k += m.ing[i]; const sc = k / G + (p === next ? 0.08 : 0) - (L.isDone(p) ? 0.05 : 0); if (sc > bs) { bs = sc; b = p; } } return b;
    },
    want(id, v = L.focus) { const p = L.part(v), t = p && Q.ingMap(p.ing)[id]; return t ? { g: t, have: v?.st.mix.ing[id] || 0 } : null; },
    needed() { const p = L.part(), o = p ? Object.keys(Q.ingMap(p.ing)) : []; for (const q of L.parts()) for (const i in Q.ingMap(q.ing)) if (!o.includes(i)) o.push(i); return o; },
    label(id) { const w = L.want(id); return ctx.nm(INGREDIENTS[id]) + (w ? ' · ' + Math.round(w.g) + ' g' : ''); },
    flavor(m) { for (const k of ['cocoa', 'darkchoc', 'milkchoc']) if (m.ing[k] > 12) return 'chocolate'; for (const k of ['carrot', 'honey', 'lemon', 'strawberry', 'raspberry', 'passion', 'coconut', 'walnuts', 'almondflour', 'rosewater', 'cinnamon', 'driedfruit']) if (m.ing[k] > 3) return k; return 'vanilla'; },
    perPx: z => 2 * (ctx.nav.focusDist - z * 0.8) * Math.tan(ctx.camera.fov * Math.PI / 360) / ctx.stage.size.h,
    pourTargets(no) { const o = []; for (const v of Object.values(L.vessels.all)) if (v !== no && SITES[v.st.site].view === 'bench' && v.st.site !== 'mixer') o.push(L.vessels.targetOf(v)); else if (v !== no && v.st.site === 'mixer' && !s.mixer) o.push(L.vessels.targetOf(v)); if (L.pans) o.push(L.pans.target); if (L.cooling) o.push(L.cooling.pail); return o; }
  };
  L.vessels = createVessels(L); L.focus = L.vessels.at('scale') || L.vessels.all.bowl; L.readout = createScale(L); L.tools = createTools(L); L.stove = createStove(L); L.mixer = createMixer(L); L.pans = createPans(L); L.oven = createOven(L); L.cooling = createCooling(L); L.micro = createMicro(L); L.rack = createRack(L); L.aids = createAids(L);
  ctx.things.set('left.bowl', L.vessels.all.bowl.group); ctx.things.set('left.pot', L.vessels.all.pot.group); ctx.things.set('left.dish', L.vessels.all.dish.group);
  const parts = [L.readout, L.tools, L.stove, L.mixer, L.pans, L.oven, L.cooling, L.micro, L.rack]; 
  // sombra só onde aparece: o que fica no armário, na prateleira alta ou é miúdo não projeta (no Baixo, só vasilhas, fôrma e batedeira)
  const trim = p => { const off = p === L.micro || p === L.oven || L.low && p !== L.pans && p !== L.mixer; p.root.traverse(o => { if (!o.isMesh || !o.castShadow) return; if (!off) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (p === L.rack || o.isInstancedMesh || o.geometry.boundingSphere.radius > 0.22) return; } o.castShadow = false; }); };
  { const b = L.rack.build; L.rack.build = () => { b(); trim(L.rack); }; }
  // monta tudo de uma vez: as peças paradas de todos os aparelhos acabam em poucas malhas comuns
  const buildAll = () => { layout.apply(isWide(ctx.camera.aspect)); setDetail(L.low); L.K.begin(); for (const p of parts) { p.build(); trim(p); } L.K.end(L.low); L.vessels.rebuild(); }; buildAll();
  const era = () => { rebuild = Math.max(rebuild, 0.05); }; for (const e of ['era', 'mode', 'quality']) ctx.events.on(e, era); ctx.events.on('unlock', ({ id }) => { if (/^(equip|ingredient|pan)\./.test(id)) era(); });
  const job = () => { if (s.job !== (ctx.job?.recipe?.id ?? null)) { s.job = ctx.job?.recipe?.id ?? null; s.done = {}; ctx.save.touch(); } partKey = ''; L.dirtyLabels = true; L.pans.suggest(); }; ctx.events.on('job:start', () => { s.job = null; s.done = {}; job(); }); ctx.events.on('job:done', job); ctx.events.on('job:stop', job);
  ctx.events.on('job:step', ({ step }) => { L.dirtyLabels = true; const h = (step?.hint || ctx.job?.stepDef?.hint || []).find?.(x => x.startsWith('ing.')); if (h) setTimeout(() => L.rack.show(h.slice(4)), 60); }); ctx.events.on('lang', () => { L.dirtyLabels = true; L.forceLabels = true; });
  ctx.events.on('resize', () => { if (isWide(ctx.camera.aspect) !== layout.wide) L.refresh(); }); ctx.events.on('theme', () => { L.dirtyLabels = L.forceLabels = true; L.pans.redrawSign(); });
  const adopt = ({ item }) => { if (item.place === 'left' && !item.slot && ready) L.cooling.adopt(item); }; ctx.events.on('store:add', adopt); ctx.events.on('store:move', adopt); let ready = false; ctx.events.on('ready', () => { ready = true; job(); L.vessels.restore(); L.cooling.restore(); });
  ctx.left = L;
  return {
    L,
    update(dt) {
      L.time += dt; const vis = ctx.nav.station === 'left' || ctx.nav.moving; if (rebuild > 0 && !ctx.input.active && !ctx.carry.item && (rebuild -= dt) <= 0) { rebuild = 0; buildAll(); }
      L.stove.update(dt, vis); L.mixer.update(dt, vis); L.oven.update(dt, vis); L.micro.update(dt, vis); L.vessels.update(dt, vis); L.cooling.update(dt, vis); L.tools.update(dt, vis); L.rack.update(dt, vis); L.pans.update(dt, vis); L.readout.update(dt, vis); L.aids.update(dt, vis);
      lt += dt; if (vis && lt > 0.3 && !L.rack.held && (L.dirtyLabels || L.forceLabels)) { lt = 0; L.dirtyLabels = L.forceLabels = false; const k = L.part()?.id || ''; if (k !== partKey) { partKey = k; L.rack.build(); } else L.rack.redrawLabels(); }
    }
  };
}
