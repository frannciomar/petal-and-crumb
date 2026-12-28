import * as THREE from 'three';
import { PANS, BATTERS } from '../data/catalog.js';
import * as Q from './chem.js';
import { loft, put, rbox, cyl, box, fuse, free, lathe } from './geo.js';
const { clamp } = Q, V3 = THREE.Vector3;
export const PLACE = [1.85, 0.1, 1.0];
// Fôrma: base em y = 0
export function panMesh(L, type) {
  const { M } = L, P = PANS[type], o = new THREE.Group(), n = L.low ? 40 : 64, r = P.r + 0.03, h = P.h; const m = type === 'clayround' ? M.clay({ side: THREE.DoubleSide, color: '#a65f3a' }) : type === 'hoop' ? M.wood({ color: '#b98a55', side: THREE.DoubleSide }) : type === 'silicone' ? M.plastic({ color: '#c8566b', roughness: 0.55, side: THREE.DoubleSide }) : L.inox({ color: '#d3d5d8', metalness: 0.72, roughness: 0.36, side: THREE.DoubleSide });
  const rows = P.shape === 'dome' ? [[0.001, 0], [0.4, 0.01], [0.72, h * 0.18], [0.92, h * 0.5], [1, h], [1.05, h + 0.02], [1.05, h - 0.02]] : [[0.001, 0.0], [0.97, 0.0], [0.985, 0.03], [1, h], [1.035, h + 0.025], [1.045, h - 0.01], [1.012, h - 0.03], [0.998, 0.02]]; put(o, loft(P.shape, rows, n, r, { uvk: 0.4 }), m); if (P.shape === 'ring') put(o, lathe([[0.3, 0], [0.24, h * 1.12], [0.2, h * 1.12], [0.25, 0]], 28), m); if (type === 'hoop') put(o, loft('round', [[0.001, 0.012], [1.0, 0.012]], n, r * 0.985, { flip: true }), M.paper({ color: '#e9d9b8' })); return fuse(o);
}
export function createPans(L) {
  const { ctx, M, g, s } = L, root = new THREE.Group(); root.position.set(...PLACE); g.add(root); s.pan ||= { type: null, mix: null }; const holder = new THREE.Group(); root.add(holder); let mesh, batter, sign, off, mound = 0, pop = 0, held = false, base; const W = new V3();
  const types = () => Object.keys(PANS).filter(k => ctx.progress.has('pan.' + k)), mixG = () => s.pan.mix ? Q.total(s.pan.mix) : 0, wanted = () => { const p = L.parts().find(p => p.kind === 'layer' && !L.isDone(p) && PANS[p.pan]) || L.parts().find(p => p.kind === 'layer' && PANS[p.pan]); return p?.pan; };
  const kindOf = m => { const id = m.done?.kind === 'layer' ? m.done : Q.identify(m, L.parts()); return id?.kind === 'layer' ? id.type : m.lt || nearLayer(m); }, nearLayer = m => { let b = 'genoise', bs = -1; for (const k in BATTERS) { const c = Q.identify({ ...m }, [{ kind: 'layer', type: k, ing: L.proto(k) }]); const q = c?.part ? c.s : 0; if (q > bs) { bs = q; b = k; } } return b; };
  function setType(t, quiet) { s.pan.type = t; if (mesh) free(mesh); mesh = panMesh(L, t); mesh.traverse(c => { if (c.isMesh) c.raycast = THREE.Mesh.prototype.raycast; }); holder.add(mesh); if (batter) { free(batter); batter = null; } pop = quiet ? 0 : 1; sign?.redraw(); ctx.save.touch(); refresh(); }
  function refresh() { const P = PANS[s.pan.type], gr = mixG(); if (gr < 1) { if (batter) { free(batter); batter = null; } return; } if (!batter) { batter = put(holder, loft(P.shape, [[0.985, 0], [0.9, 0.012], [0.7, 0.05], [0.45, 0.09], [0.2, 0.115], [P.shape === 'ring' ? 0.28 : 0.001, 0.12]], L.low ? 36 : 56, P.r, { uvk: 0.6 }), M.batter({ color: '#ffffff' }), 0, 0, 0, { cast: false, pick: false }); batter.scale.y = 0.2; } const b = Q.prep(s.pan.mix, s.pan.lt || 'genoise'); batter.position.y = Math.min(P.h * 0.98, 0.03 + Q.rawH(b, P)); batter.material.color.set(Q.toHex(Q.color(s.pan.mix))); batter.material.roughness = 0.2 + Q.visc(s.pan.mix) * 0.25; }
  const cap = () => { const P = PANS[s.pan.type]; return Q.areaOf(P) * P.h * 0.92 - (s.pan.mix ? Q.volume(s.pan.mix) : 0); };
  const target = { key: 'pan', get x() { return root.position.x; }, get z() { return root.position.z; }, y: PLACE[1] + 0.8, get R() { return PANS[s.pan.type].r; }, top: () => PLACE[1] + (batter ? batter.position.y : 0.03), room: cap, get want() { const p = L.vessels.held?.v.st.mix, id = p && Q.identify(p, L.parts()); if (id?.part?.kind !== 'layer') return 0; let t = 0; for (const k of Object.values(Q.ingMap(id.part.ing))) t += k; return t / (id.part.count || 1); }, have: mixG,
    take(o) { if (!s.pan.mix) { s.pan.mix = Q.newMix(); s.pan.lt = kindOf(o); s.pan.part = o.done?.part; } const G = mixG(); Q.join(s.pan.mix, o); s.pan.mix.homog = Math.max(s.pan.mix.homog, G ? 0 : o.homog); s.pan.mix.done = { kind: 'layer', type: s.pan.lt }; mound = Math.min(1, mound + 0.08); refresh(); },
    done(gr) { if (gr < 15) return; const P = PANS[s.pan.type], f = 1 - cap() / (Q.areaOf(P) * P.h * 0.92), w = f < 0.1 ? 0.4 : f < 0.7 ? 1 : 1 - (f - 0.7) * 2.6; ctx.tech('fillpan', clamp(w * (0.5 + 0.5 * s.pan.mix.homog)), { pan: s.pan.type }); ctx.say(f > 0.75 ? 'left.panFull' : 'left.panDone', { sec: 3 }); } };
  function build() {
    off?.(); sign?.dispose(); if (base) free(base); const e = ctx.progress.era; base = new THREE.Group(); root.add(base); const w = e < 4 ? M.wood({ color: '#94683c' }) : M.steel(); if (e < 4) put(base, rbox(2.5, 0.09, 2.3, 0.04), w, 0, -0.055, 0); else { for (let i = 0; i < 13; i++) put(base, cyl(0.014, 0.014, 2.3, 5), w, -1.2 + i * 0.2, -0.02, 0, { rx: Math.PI / 2 }); for (const z of [-1.12, 0, 1.12]) put(base, cyl(0.02, 0.02, 2.5, 6), w, 0, -0.045, z, { rz: Math.PI / 2 }); } fuse(base); base.traverse(c => { c.raycast = () => {}; });
    sign = ctx.sign({ w: 384, h: 84, width: 1.35, draw(c, w, h) { c.fillStyle = '#f3e6cb'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a98f6d'; c.lineWidth = 4; c.strokeRect(5, 5, w - 10, h - 10); c.fillStyle = '#3a2418'; c.textAlign = 'center'; c.textBaseline = 'middle'; const n = ctx.nm(PANS[s.pan.type] || {}); let f = 40; c.font = `600 ${f}px Georgia, serif`; while (c.measureText(n).width > w - 30 && f > 18) c.font = `600 ${--f}px Georgia, serif`; c.fillText(n, w / 2, h / 2 + 2); } }); sign.mesh.position.set(0, 0.1, 1.42); sign.mesh.rotation.x = -0.8; sign.mesh.raycast = () => {}; root.add(sign.mesh);
    const ok = types(); if (!s.pan.type || !ok.includes(s.pan.type)) { s.pan = { type: wanted() && ok.includes(wanted()) ? wanted() : ok.includes('round20') ? 'round20' : ok[0], mix: null }; } setType(s.pan.type, true); ctx.things.set('left.pans', holder);
    off = ctx.input.add(holder, { station: 'left', view: ['bench', 'close'], plane: 0.6, onMove(e2) { if (e2.dist > 9 && !held) lift(e2); }, onTap() { if (mixG() > 1) { ctx.say('left.panReady'); return; } const l = types(), i = l.indexOf(s.pan.type); setType(l[(i + 1) % l.length]); ctx.audio.play('metal', { vol: 0.5, pitch: 1.1 }); } });
  }
  function lift(e) { if (ctx.carry.item) return; held = true; const box = new THREE.Group(); g.add(box); box.position.copy(root.position); box.add(holder); const item = { kind: 'pan', pan: s.pan }; if (!ctx.carry.take(e, { item, object: box, onCancel: back })) { back(); } }
  const back = () => { root.add(holder); holder.position.set(0, 0, 0); held = false; };
  ctx.carry.zone({ station: 'left', view: 'bench', at: [PLACE[0], 0.9, PLACE[2]], r: 1.2, accepts: i => i.kind === 'pan', onDrop() { back(); } });
  return {
    root,
    build, target, get type() { return s.pan.type; }, get g() { return mixG(); }, suggest() { const w = wanted(); if (w && !held && mixG() < 1 && s.pan.type !== w && ctx.progress.has('pan.' + w)) setType(w); },
    // a fôrma cheia saiu para o forno: entra outra vazia
    consume() { const p = s.pan; s.pan = { type: p.type, mix: null }; back(); setType(p.type); L.pans.suggest(); return p; }, back,
    update(dt, vis) { if (!vis) return; mound *= Math.exp(-dt * (s.pan.mix ? 1.6 * (1.15 - Q.visc(s.pan.mix)) : 1)); if (batter) batter.scale.y = 0.12 + mound; pop = Math.max(0, pop - dt * 3); if (!held) { holder.position.y = Math.sin(pop * Math.PI) * 0.5; holder.rotation.y = pop * 1.5; } }
  };
}
void W0; function W0() { return box; }
