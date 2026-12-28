import * as THREE from 'three';
import { fuse, free } from './geo.js';
// Materiais da área, um de cada por montagem: quem usa a mesma cor divide o mesmo material, e tudo o que não se mexe vira poucas malhas.
// Os papéis do tema (accent, utensil, metal, textile, shelf, counter) deixam o jogador ter a cozinha inteira da cor que quiser.
const ACC = ['#a8623c', '#8a4a2c', '#a3532f', '#3f6a7d', '#a8433a', '#3f7f6c', '#7fc4b8', '#e88fa2'], UTE = ['#b5673c', '#9b5836', '#c08a5a', '#e9dfca', '#efe6d0', '#e3eadf', '#f3dccf', '#f6efe8'];
export function createKit(ctx, g) {
  const M = ctx.mats, cache = new Map(), fixed = new THREE.Group(); fixed.name = 'fixed'; g.add(fixed); let fine = null; const ghost = new THREE.MeshBasicMaterial({ visible: false });
  const mt = (key, make, role) => { if (!cache.has(key)) { const m = make(); if (role) ctx.theme?.paint(m, role); m.userData.shared = true; cache.set(key, m); } return cache.get(key); };
  const brush = () => fine ||= M.repeat(M.tex.brushed().bump, [0.6, 3]);       // escovado fino: em peça grande o desenho padrão parece madeira
  const K = {
    mt, fixed, era: () => ctx.progress.era, acc: () => ACC[ctx.progress.era] || ACC[7], ute: () => UTE[ctx.progress.era] || UTE[7],
    steel: () => mt('steel', () => M.steel({ color: '#dcdad6', metalness: 0.78, roughness: 0.24 }), 'metal'),
    inox: () => mt('inox', () => K.inoxNew(), 'metal'), inoxNew: p => M.make({ color: '#d9d8d5', metalness: 0.45, roughness: 0.52, roughnessMap: brush(), ...p }),
    brass: () => mt('brass', () => M.gold({ roughness: 0.32 }), 'metal'), iron: () => mt('iron', () => M.iron({ roughness: 0.5 })),
    accent: () => mt('accent', () => M.ceramic({ color: K.acc(), roughness: 0.24 }), 'accent'), utensil: () => mt('utensil', () => M.ceramic({ color: K.ute(), roughness: 0.3 }), 'utensil'),
    clay: () => mt('clay', () => M.clay({ color: '#a9633f' }), 'utensil'), dark: () => mt('dark', () => M.make({ color: '#1d1b1c', roughness: 0.55 })), black: () => mt('black', () => M.make({ color: '#0d0d10', roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 })),
    wood: () => mt('wood', () => M.wood({ color: '#a87343' })), oak: () => mt('oak', () => M.wood({ color: '#7a5030' })), linen: () => mt('linen', () => M.cloth({ color: '#efe4cf' }), 'textile'), slab: () => mt('slab', () => M.marble({ color: '#f1ece4' }), 'counter'),
    // peça que não se mexe: entra na malha comum da área
    fix(o, cast = true) { o.traverse(c => { c.raycast = () => {}; if (!cast) c.castShadow = false; }); fixed.add(o); return o; },
    begin() { for (const c of [...fixed.children]) free(c); for (const m of cache.values()) m.dispose(); cache.clear(); },
    end(low) { fixed.traverse(o => { if (!o.isMesh || !o.castShadow) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (low || o.geometry.boundingSphere.radius < 0.24) o.castShadow = false; }); if (fixed.children.length) { fuse(fixed); for (const c of [...fixed.children]) if (!c.isMesh) c.removeFromParent(); fixed.traverse(c => { c.raycast = () => {}; }); } },
    // caixa invisível: para o brilho do próximo passo apontar a coisa certa
    mark(id, parent, w, h, d, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ghost); m.position.set(x, y, z); m.raycast = () => {}; parent.add(m); ctx.things.set(id, m); return m; }
  };
  ghost.userData.shared = true; return K;
}
