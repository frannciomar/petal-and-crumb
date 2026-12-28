import * as THREE from 'three';
import { INGREDIENTS } from '../data/catalog.js';
import * as Q from './chem.js';
import { SITES } from './vessels.js';
import { box, cyl, rbox, lathe, tor, tube, put, fuse, free } from './geo.js';
// Balança sob a tigela e a plaquinha que diz o que está caindo e quanto falta.
export function createScale(L) {
  const { ctx, M, g } = L, root = new THREE.Group(), C = SITES.scale.p; root.position.set(C[0], 0, C[2]); g.add(root); let sign, needle, cur = null, t = 0, last = '', ang = 0;
  function build() {
    if (sign) sign.dispose(); for (const c of [...root.children]) free(c); needle = null; const id = ctx.progress.best('scale')?.id || 'balance', st = new THREE.Group(), y = C[1];
    if (id === 'digiscale') { put(st, rbox(1.9, 0.16, 1.7, 0.07, 3), M.plastic({ color: '#f3efe9', roughness: 0.3 }), 0, 0.1, 0.08); put(st, cyl(0.72, 0.76, 0.05, 48), M.brushed(), 0, y - 0.05, 0); put(st, cyl(0.3, 0.3, 0.12, 20), M.steel(), 0, 0.23, 0); }
    else if (id === 'springscale') { const en = M.ceramic({ color: ctx.progress.era >= 6 ? '#9fd3c9' : '#c9463a' }); put(st, lathe([[0, 0], [0.8, 0], [0.82, 0.06], [0.5, 0.2], [0.3, 0.26], [0, 0.26]], 36), en); put(st, cyl(0.7, 0.66, 0.05, 40), M.steel(), 0, y - 0.04, 0); }
    else { const br = M.gold({ color: '#c99a45' }); put(st, rbox(1.7, 0.1, 0.9, 0.04), M.wood({ color: '#6f4726' }), 0, 0.05, 0); put(st, cyl(0.74, 0.6, 0.07, 36), br, 0, y - 0.05, 0); put(st, cyl(0.06, 0.09, 0.22, 12), br, 0, 0.18, 0); const arm = put(st, box(2.5, 0.05, 0.05), br, 0.05, 0.16, -0.62); void arm; put(st, cyl(0.26, 0.22, 0.05, 24), br, 1.2, 0.22, -0.62); for (let i = 0; i < 3; i++) put(st, cyl(0.07 - i * 0.012, 0.075 - i * 0.012, 0.16 - i * 0.03, 12), M.iron(), 1.1 + i * 0.11, 0.32, -0.62 + (i % 2) * 0.1); }
    fuse(st); root.add(st); st.traverse(c => { c.raycast = () => {}; }); const lcd = id === 'digiscale';
    sign = ctx.sign({ w: 512, h: 176, width: 1.9, emissive: lcd ? 0.75 : 0, draw: (c, w, h) => draw(c, w, h, lcd) }); sign.mesh.position.set(0, 0.36, 1.32); sign.mesh.rotation.x = -0.72; root.add(sign.mesh); sign.mesh.raycast = () => {}; put(root, rbox(2.02, 0.76, 0.06, 0.05), lcd ? M.plastic({ color: '#2b2a2c' }) : M.wood({ color: '#7a5030' }), 0, 0.345, 1.285, { rx: -0.72, pick: false }); put(root, rbox(0.5, 0.3, 0.2, 0.04), lcd ? M.plastic({ color: '#f3efe9' }) : M.wood({ color: '#7a5030' }), 0, 0.14, 1.1, { pick: false });
    if (!lcd) { needle = put(root, new THREE.ConeGeometry(0.02, 0.3, 6), M.make({ color: '#b3261c' }), 0.82, 0.3, 1.36, { pick: false }); needle.geometry.translate(0, 0.13, 0); needle.rotation.x = -0.72; }
    ctx.things.set('left.scale', sign.mesh); last = '';
  }
  function draw(c, w, h, lcd) {
    c.fillStyle = lcd ? '#0d1a1c' : '#2f3a35'; c.fillRect(0, 0, w, h); c.textBaseline = 'middle'; c.fillStyle = lcd ? '#9ff0e2' : '#f5efdf'; const v = cur?.v || L.vessels?.at('scale'); if (!v) { c.textAlign = 'center'; c.font = '700 88px Georgia, serif'; c.fillText('0 g', w / 2, 74); c.font = '500 36px Georgia, serif'; c.fillText(ctx.t('left.scaleIdle'), w / 2, 142); return; } const f = 'Georgia, serif', id = cur?.id;
    if (id) { const have = shownG(v, id), w0 = L.want(id, v), exact = v.st.site === 'scale'; c.textAlign = 'left'; let s = 46; c.font = `600 ${s}px ${f}`; const n = ctx.nm(INGREDIENTS[id]); while (c.measureText(n).width > w - 40 && s > 22) c.font = `600 ${--s}px ${f}`; c.fillText(n, 20, 38); const txt = exact ? (have < 20 ? have.toFixed(1) : Math.round(have)) : '≈ ' + Math.round(have / 10) * 10; c.font = `700 84px ${f}`; c.fillText(txt + ' g', 20, 112); if (w0?.g) { const r = have / w0.g; c.textAlign = 'right'; c.font = `600 50px ${f}`; c.fillStyle = Math.abs(r - 1) < 0.05 ? '#8fe07a' : r > 1 ? '#ff9a6a' : '#ffd58a'; c.fillText('/ ' + (w0.g < 10 ? w0.g : Math.round(w0.g)) + ' g', w - 18, 106); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(20, 156, w - 40, 10); c.fillStyle = Math.abs(r - 1) < 0.05 ? '#8fe07a' : r > 1 ? '#ff9a6a' : '#ffd58a'; c.fillRect(20, 156, (w - 40) * Math.min(1, r), 10); } }
    else { const m = v.st.mix, G = Q.total(m); c.textAlign = 'center'; c.font = `700 88px ${f}`; c.fillText(Math.round(G) + ' g', w / 2, 74); c.font = `500 36px ${f}`; const p = m.done ? v.id0 : null; c.fillText(G < 1 ? ctx.t('left.scaleIdle') : p ? ctx.nm(L.def(p.kind, p.type)) : Math.round(m.T) + ' °C', w / 2, 142); }
  }
  const shownG = (v, id) => (v.st.mix.ing[id] || 0) + (L.tools?.sieveOn(v)?.[id] || 0);
  return { root, build, redraw() { last = ''; }, add(id, v) { cur = { id, v, t: 0 }; }, pour() { },
    update(dt, vis) { if (cur && (cur.t += dt) > 3.5 && !L.rack?.held) cur = null; if (!vis || (t += dt) < 0.11) return; t = 0; const v = cur?.v || L.vessels.at('scale'); if (!v) { if (last !== 'x') { last = 'x'; sign.redraw(); } return; } const G = cur ? shownG(v, cur.id) : Q.total(v.st.mix), k = [cur?.id, G.toFixed(1), v.id, Math.round(v.st.mix.T), v.st.mix.done?.type].join(); if (k !== last) { last = k; sign.redraw(); } if (needle) { const w = cur && L.want(cur.id, v)?.g, a = w ? Q.clamp(G / w, 0, 1.4) * -1.2 + 1.2 : 1.1 - Q.clamp(G / 1200) * 2.2; ang += (a - ang) * 0.4; needle.rotation.z = ang; } } };
}
void tor; void tube;
