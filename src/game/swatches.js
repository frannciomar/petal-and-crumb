// Leque de amostras pendurado na parede: abre o menu de cores da cozinha. As lâminas mostram as cores em uso.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { eraColors } from '../render/kitchen.js';
import * as A from './art.js';
const ROLES = ['wall', 'tile', 'cabinet', 'accent', 'utensil'];
export const colorsOf = (ctx, id) => { const p = ctx.theme.PALETTES.find(q => q.id === id); return p && id !== 'era' ? p.colors : eraColors(ctx.progress.era); };
// cores em vigor, juntando o que foi escolhido para cada parte
export const colorsNow = ctx => { const c = ctx.theme.choice, o = {}; for (const part in ctx.theme.PARTS) { const s = colorsOf(ctx, c[part]); for (const r of ctx.theme.PARTS[part]) o[r] = s[r]; } return o; };
export const paletteName = (ctx, p) => p.name[ctx.i18n.getLang()] || p.name.en;
export function createSwatches(ctx, more) {
  const g = new THREE.Group(), n = 5, card = (w, h, z, dy) => { const s = new THREE.Shape(), r = 0.07, y0 = -h + dy, y1 = dy; s.moveTo(-w / 2 + r, y0); s.lineTo(w / 2 - r, y0); s.quadraticCurveTo(w / 2, y0, w / 2, y0 + r); s.lineTo(w / 2, y1); s.lineTo(-w / 2, y1); s.lineTo(-w / 2, y0 + r); s.quadraticCurveTo(-w / 2, y0, -w / 2 + r, y0); return new THREE.ShapeGeometry(s, 3).toNonIndexed().translate(0, 0, z); };
  g.name = 'swatches'; g.position.set(...ctx.ANCHORS.center.swatches); ctx.stations.center.add(g); let mesh = null; const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
  function build() {
    const now = colorsNow(ctx), l = [], put = (q, c) => { const k = new THREE.Color(c), m = q.attributes.position.count, a = new Float32Array(m * 3); for (let i = 0; i < m; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); l.push(q); };
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.3; put(card(0.4, 1.2, i * 0.012, 0.12).rotateZ(a), '#fffaf0'); put(card(0.33, 0.8, i * 0.012 + 0.005, -0.24).rotateZ(a), now[ROLES[i]]); }
    put(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 12).toNonIndexed().rotateX(Math.PI / 2).translate(0, 0, 0.08), '#d9a548'); const q = mergeGeometries(l); if (mesh) { mesh.geometry.dispose(); mesh.geometry = q; } else { mesh = new THREE.Mesh(q, mat); mesh.raycast = () => {}; g.add(mesh); }
  }
  build(); for (const e of ['theme', 'era', 'mode']) ctx.events.on(e, build);
  const open = () => {
    const c = ctx.theme.choice, one = c.wall === c.furniture && c.wall === c.tools ? c.wall : null, items = ctx.theme.PALETTES.map(p => ({ id: p.id, label: paletteName(ctx, p), icon: (k, s) => A.swatch(k, s / 2, s / 2, s * 0.45, colorsOf(ctx, p.id)), selected: p.id === one }));
    items.push({ id: '+', label: ctx.t('game.k.more'), icon: (k, s) => A.icon(k, 'palette', s / 2, s / 2, s * 0.42, '#9c3b32') });
    ctx.menu.open({ at: g, title: ctx.t('game.k.menu'), items, onPick(id) { if (id === '+') { more(); return; } ctx.theme.set('all', id); ctx.menu.select(id); ctx.audio.play('good', { vol: 0.4 }); return false; } });
  };
  const hit = ctx.input.proxy(new THREE.BoxGeometry(1.7, 1.5, 0.3), g); hit.position.y = -0.55; ctx.input.add(hit, { station: 'center', view: 'bench', cursor: 'pointer', onTap: open }); ctx.things.set('swatches', hit); return { open };
}
