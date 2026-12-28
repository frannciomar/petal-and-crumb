import * as THREE from 'three';
import { INGREDIENTS } from '../data/catalog.js';
import * as Q from './chem.js';
import { SITES } from './vessels.js';
import { cyl, rbox, slab, lathe, tor, sph, put, fuse, free } from './geo.js';
// Balança sob a tigela e a plaquinha que diz o que está caindo e quanto falta.
export function createScale(L) {
  const { ctx, M, g } = L, root = new THREE.Group(), C = SITES.scale.p; g.add(root); let sign, needle, cur = null, t = 0, last = '', ang = 0;
  // visor num berço inclinado à frente do prato, ligado ao corpo
  const TILT = -0.72, SY = 0.35, SZ = 1.24;
  function build() {
    if (sign) sign.dispose(); for (const c of [...root.children]) free(c); root.position.set(C[0], 0, C[2]); needle = null; const id = ctx.progress.best('scale')?.id || 'balance', K = L.K, st = new THREE.Group(), y = C[1]; st.position.copy(root.position); const lcd = id === 'digiscale', br = K.brass(), steel = K.steel();
    if (lcd) { put(st, slab(1.68, 1.62, 0.17, 0.3, 0.05), K.utensil(), 0, 0.03, 0.02); put(st, slab(1.72, 1.66, 0.03, 0.31, 0.01), K.accent(), 0, 0.09, 0.02); put(st, lathe([[0, 0], [0.4, 0], [0.4, 0.06], [0.7, 0.09], [0.76, 0.11], [0.77, 0.13], [0.74, 0.14], [0, 0.135]], 48), steel, 0, 0.2, 0); for (const x of [-0.72, 0.72]) for (const z of [-0.6, 0.64]) put(st, cyl(0.09, 0.1, 0.04, 12), K.dark(), x, 0.02, z); }
    else if (id === 'springscale') { put(st, lathe([[0, 0], [0.8, 0], [0.84, 0.03], [0.83, 0.07], [0.62, 0.12], [0.46, 0.18], [0.36, 0.24], [0, 0.24]], 44), K.accent()); put(st, tor(0.82, 0.016, 6, 44), br, 0, 0.055, 0, { rx: Math.PI / 2 }); put(st, lathe([[0, 0], [0.62, 0], [0.74, 0.03], [0.77, 0.07], [0.75, 0.075], [0.6, 0.04], [0, 0.04]], 44), steel, 0, y - 0.075, 0); put(st, cyl(0.1, 0.12, 0.06, 16), steel, 0, 0.25, 0); }
    else { put(st, slab(1.8, 1.5, 0.08, 0.12, 0.02), K.oak(), 0, 0, -0.06); put(st, lathe([[0, 0], [0.5, 0], [0.7, 0.03], [0.77, 0.08], [0.75, 0.085], [0.6, 0.045], [0, 0.04]], 40), br, 0, y - 0.085, 0); put(st, lathe([[0, 0], [0.16, 0], [0.13, 0.04], [0.06, 0.08], [0.06, 0.2], [0, 0.2]], 18), br, 0, 0.08, 0); for (let i = 0; i < 3; i++) { const r = 0.085 - i * 0.016; put(st, lathe([[0, 0], [r, 0], [r, r * 1.5], [r * 0.4, r * 1.8], [r * 0.55, r * 2.3], [0, r * 2.4]], 14), K.iron(), -0.74 + i * 0.2, 0.08, 0.52); } }
    const cs = lcd ? K.dark() : id === 'springscale' ? K.accent() : K.oak(); put(st, rbox(2.02, 0.74, 0.07, 0.035), cs, 0, SY - 0.012, SZ - 0.034, { rx: TILT }); put(st, rbox(1.5, 0.3, 0.3, 0.05), cs, 0, 0.19, SZ - 0.2); if (!lcd) for (const x of [-0.95, 0.95]) for (const q of [-0.3, 0.3]) put(st, sph(0.024, 8, 6), br, x, SY + q * Math.cos(TILT), SZ + q * Math.sin(TILT) + 0.01); K.fix(st);
    sign = ctx.sign({ w: 512, h: 176, width: 1.84, emissive: lcd ? 0.75 : 0, draw: (c, w, h) => draw(c, w, h, lcd) }); sign.mesh.position.set(0, SY + 0.03, SZ + 0.026); sign.mesh.rotation.x = TILT; root.add(sign.mesh); sign.mesh.raycast = () => {};
    if (!lcd) { needle = put(root, new THREE.ConeGeometry(0.02, 0.26, 6), M.make({ color: '#b3261c' }), 0.76, SY - 0.02, SZ + 0.09, { pick: false, cast: false }); needle.geometry.translate(0, 0.11, 0); needle.rotation.x = TILT; }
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
