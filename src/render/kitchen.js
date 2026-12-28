import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STATIONS, ROOM, ANCHORS, SPAN } from '../core/config.js';
import * as X from './textures.js';
import { imageTexture } from './images.js';
// Sala, bancadas, janela e prateleiras. As máquinas e utensílios pertencem às estações. setEra(i) troca os acabamentos.
const LOOK = [
  { wall: () => X.plaster('#c9a276'), low: () => X.plaster('#b98d60'), top: ['stone', '#a58d6d'], cab: '#7a5436', floor: () => X.earth('#8a6748'), rough: 0.95, sun: '#ffd9a0', shelf: '#6f4a2c' },
  { wall: () => X.stone('#93887a'), low: () => X.stone('#857a6c'), top: ['wood', '#80552f'], cab: '#4e3421', floor: () => X.stone('#6f665b', { blocks: 4 }), rough: 0.9, sun: '#ffdcae', shelf: '#4c321f' },
  { wall: () => X.plaster('#d7b27a'), low: () => X.plaster('#b67a4c'), top: ['wood', '#8f5a34'], cab: '#5b3622', floor: () => X.tile('#a9603c', { nx: 4, ny: 4, running: false }), rough: 0.85, sun: '#ffe0b4', shelf: '#54321e' },
  { wall: () => X.plaster('#b9cdd2'), low: () => X.plaster('#e9e3d2'), top: ['marble', '#ece5da', '#a49a90'], cab: '#d9d3c2', floor: () => X.wood('#8c623c', { planks: 6 }), rough: 0.7, sun: '#ffe8c8', shelf: '#e4dcc8' },
  { wall: () => X.plaster('#6f8a78'), low: () => X.tile('#efeadb'), top: ['marble', '#efeae1', '#8d8890'], cab: '#4a2f20', floor: () => X.tile('#cfc7b8', { nx: 4, ny: 4, running: false }), rough: 0.45, sun: '#ffe8c8', shelf: '#4d3121' },
  { wall: () => X.plaster('#efe5c8'), low: () => X.tile('#bcd3c2', { nx: 6, ny: 6, running: false }), top: ['marble', '#f2efe8', '#9a9a9a'], cab: '#e9e2cd', floor: () => X.tile('#5c5a55', { nx: 4, ny: 4, running: false }), rough: 0.35, sun: '#ffeacb', shelf: '#e8e0ca' },
  { wall: () => X.plaster('#f4d9cf'), low: () => X.tile('#a9d8d0', { nx: 6, ny: 6, running: false }), top: ['marble', '#f7f3ec', '#d8c2ba'], cab: '#f5efe2', floor: () => X.tile('#e9dcc7', { nx: 4, ny: 4, running: false }), rough: 0.3, sun: '#fff0d8', shelf: '#f7f0e2' },
  { wall: () => X.plaster('#e8d5cb'), low: () => X.tile('#f6efe9'), top: ['marble', '#efebe6', '#85797a'], cab: '#5f7466', floor: () => X.wood('#b98b5f', { planks: 6 }), rough: 0.22, sun: '#ffe8cc', shelf: '#9a6638' }
];
export function createKitchen(ctx) {
  const { scene, mats } = ctx, stations = {}, room = new THREE.Group(); room.name = 'room'; scene.add(room);
  const plane = (w, h) => new THREE.PlaneGeometry(w, h), std = p => new THREE.MeshStandardMaterial(p);
  const uv = (g, sx, sy) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); return g; };
  // luz do lugar: quinas, vão sob a prateleira e pé dos armários escurecem; a luz se concentra na bancada. No tampo entram a sombra de contato e a farinha espalhada.
  const placed = (m, top) => { const cu = ctx.stage.contact.uniforms, fl = top ? { value: X.flour().map } : null; m.onBeforeCompile = s => { if (top) Object.assign(s.uniforms, cu, { tFlour: fl });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp; varying vec2 vWp; varying float vSy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position; vWp = (modelMatrix * vec4(position, 1.0)).xz; vSy = abs(modelMatrix[3].x) < 1.0 ? 4.7 : 4.0;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp; varying vec2 vWp; varying float vSy;' + (top ? ' uniform sampler2D tContact, tFlour; uniform vec4 uContact; uniform float uContactK; float vFl = 0.0;' : ''))
        .replace('#include <map_fragment>', '#include <map_fragment>' + (top ? '\n{ vec2 q = vWp * 0.115; vFl = texture2D(tFlour, q).r * smoothstep(0.5, 1.9, length(vLp.xz * vec2(0.62, 0.85) - vec2(0.0, 0.2))) * step(-0.05, vLp.y) * 0.62; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.9, 0.82), vFl); }' : ''))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (top ? '\nroughnessFactor = mix(roughnessFactor, 0.95, vFl);' : ''))
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
{ vec3 p = vLp; float o = 1.0, wall = smoothstep(-3.3, -3.5, p.z), under = vSy - 0.2 - p.y;
  o *= 1.0 - 0.6 * wall * exp(-abs(p.y) / 0.55) * step(-0.4, p.y); o *= 1.0 - 0.5 * (1.0 - wall) * step(-0.45, p.y) * step(p.y, 0.05) * exp(-(p.z + 3.55) / 0.6);
  o *= 1.0 - 0.62 * wall * step(0.0, under) * exp(-under / 0.75) * smoothstep(4.6, 3.6, abs(p.x));
  float g = mix(1.0, 0.45, smoothstep(0.0, -8.5, p.y)) * mix(1.0, 0.45, smoothstep(5.0, 11.0, p.y)) * mix(1.0, 0.9, wall);
  ${top ? 'vec2 c = (vWp - uContact.xy) * uContact.z + 0.5; if (vLp.y > -0.05 && c.x > 0.0 && c.x < 1.0 && c.y > 0.0 && c.y < 1.0) { float k = texture2D(tContact, c).r * uContactK; o *= 1.0 - 0.74 * k; }' : ''}
  vec3 ao = pow(vec3(o), vec3(0.85, 1.0, 1.1)) * g; reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; reflectedLight.directDiffuse *= mix(vec3(1.0), ao, 0.8); reflectedLight.directSpecular *= mix(1.0, o, 0.7);
  ${top ? '#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect *= ao * (1.0 - vFl); clearcoatSpecularDirect *= o * (1.0 - vFl);\n#endif\n' : ''} }`); }; const key = 'lugar' + (top ? 1 : 0); m.customProgramCacheKey = () => key; return m; };
  const nz = (m, k) => { m.normalScale = new THREE.Vector2(k, k); return m; };
  const mWall = placed(nz(std(), 0.7)), mLow = placed(nz(std(), 0.5)), mFloor = placed(nz(std(), 0.7)), mTop = placed(nz(mats.make({ clearcoat: 0.5, clearcoatRoughness: 0.1 }), 0.4), true), mCab = placed(nz(std({ roughness: 0.5 }), 0.35)), mShelf = placed(nz(std({ roughness: 0.55 }), 0.5)), mBrass = mats.gold({ roughness: 0.35 }), mDark = std({ color: '#191412', roughness: 1 });
  // desenho do tampo e da parede medido no mundo, para não haver emenda entre as três áreas
  const span = (g, x0, div) => { const a = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < a.count; i++) u.setX(i, (a.getX(i) + x0) / div); return g; };
  const add = (p, g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
  const fl = add(room, uv(plane(52, 32), 8.67, 5), mFloor, 0, ROOM.floor, 9, false); fl.rotation.x = -Math.PI / 2;
  const ce = add(room, plane(52, 32), std({ color: '#cbb9a6', roughness: 1 }), 0, ROOM.ceil, 9, false); ce.rotation.x = Math.PI / 2;
  const topMat = [], frame = (p, w, h, x, y, z, b = 0.42) => { for (const [a, c, dx, dy] of [[w, b, 0, h / 2 - b / 2], [w, b, 0, b / 2 - h / 2], [b, h - 2 * b, w / 2 - b / 2, 0], [b, h - 2 * b, b / 2 - w / 2, 0]]) add(p, uv(ctx.settings.quality === 'low' ? new THREE.BoxGeometry(a, c, 0.1) : new RoundedBoxGeometry(a, c, 0.1, 1, 0.022), a / 4, c / 4), mCab, x + dx, y + dy, z); };
  for (const id in STATIONS) {
    const S = STATIONS[id], g = stations[id] = new THREE.Group(); g.name = id; g.position.set(...S.pos); g.rotation.y = S.yaw; scene.add(g); g.updateMatrixWorld();
    const c = id === 'center', end = id === 'left' ? -1 : id === 'right' ? 1 : 0, EXT = 9, half = SPAN / 2, wide = SPAN + (end ? EXT : 0), cx = end * EXT / 2, fx = new THREE.Group(); fx.name = 'fixture'; g.add(fx);
    add(fx, span(uv(plane(wide, 9), 1, 9 / 5), g.position.x + cx, 5), mWall, cx, 10.5, ROOM.back, false); add(fx, span(uv(plane(wide, 15), 1, 15 / 4), g.position.x + cx, 4), mLow, cx, -1.5, ROOM.back + 0.02, false); add(fx, new THREE.BoxGeometry(wide, 0.16, 0.12), mShelf, cx, 6.05, ROOM.back + 0.08, false);
    // tampo contínuo (sem chanfro nas emendas) e armário com vão aberto no meio (|x| < 3.65)
    const top = add(fx, span(uv(new THREE.BoxGeometry(wide, 0.4, 6.9), 1, 1.35), g.position.x + cx, 5), mTop, cx, -0.2, -0.1); topMat.push(top);
    for (const s of [-1, 1]) { const w = half - 3.65; add(fx, new THREE.BoxGeometry(w, 7.7, 6.4), mCab, s * (3.65 + w / 2), -4.25, -0.2); add(fx, new THREE.CylinderGeometry(0.05, 0.05, 1.1, 10), mBrass, s * 3.95, -2.1, 3.1); }
    if (end) for (const x of [half + 2.25, half + 6.75]) { add(fx, new THREE.BoxGeometry(4.5, 7.7, 6.4), mCab, end * x, -4.25, -0.2); add(fx, new RoundedBoxGeometry(4.1, 6.9, 0.12, 2, 0.05), mCab, end * x, -4.25, 3.03); frame(fx, 4.1, 6.9, end * x, -4.25, 3.12); add(fx, new THREE.CylinderGeometry(0.05, 0.05, 1.1, 10), mBrass, end * (x - 1.6), -2.1, 3.3); }
    const drawer = ANCHORS[id].drawer; add(fx, new THREE.BoxGeometry(7.3, 1.3, 6.2), mCab, 0, -7.4, -0.2); add(fx, new THREE.BoxGeometry(7.3, 7.6, 0.1), mDark, 0, -4.2, -3.1, false); add(fx, new THREE.BoxGeometry(7.3, 0.2, 6.2), mCab, 0, -0.5, -0.2, false);
    if (drawer) { add(fx, new THREE.BoxGeometry(7.3, 4.1, 6.2), mCab, 0, -4.7, -0.2); for (const y of [-3.7, -5.7]) { add(fx, new RoundedBoxGeometry(7, 1.75, 0.12, 2, 0.05), mCab, 0, y, 2.98); frame(fx, 7, 1.75, 0, y, 3.06, 0.24); add(fx, new THREE.CylinderGeometry(0.05, 0.05, 1.6, 10), mBrass, 0, y + 0.1, 3.24).rotation.z = Math.PI / 2; } }
    add(fx, new THREE.BoxGeometry(wide, 0.9, 5.8), mDark, cx, -8.5, -0.5, false);
    // prateleira alta: tampo em shelfY
    const sy = ANCHORS[id].shelfY; add(fx, new RoundedBoxGeometry(c ? 8.4 : 7.4, 0.2, 2.1, 2, 0.05), mShelf, 0, sy - 0.1, -2.5); for (const x of [-3, 3]) add(fx, new THREE.BoxGeometry(0.14, 0.7, 1.4), mBrass, x, sy - 0.52, -2.85);
    // pendente
    const lx = 0; add(fx, new THREE.CylinderGeometry(0.03, 0.03, 4, 6), mDark, lx, 13, 0.6, false); const sh = add(fx, new THREE.CylinderGeometry(0.25, 1.1, 0.8, 28, 1, true), mBrass, lx, 10.8, 0.6, false); sh.material.side = THREE.DoubleSide; add(fx, new THREE.SphereGeometry(0.36, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(3) }), lx, 10.6, 0.6, false);
  }
  // tudo que é fixo e do mesmo material vira uma malha só
  const fuse = g => {  const by = new Map(); for (const o of [...g.children]) { if (!o.isMesh || o.name || o.children.length) continue; const k = o.material.uuid + o.castShadow; (by.get(k) || by.set(k, []).get(k)).push(o); } for (const l of by.values()) { const m = new THREE.Mesh(mergeGeometries(l.map(o => { o.updateMatrix(); const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry; return q.applyMatrix4(o.matrix); })), l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = true; l.forEach(o => { o.removeFromParent(); o.geometry.dispose(); }); g.add(m); } };
  for (const id in stations) fuse(stations[id].getObjectByName('fixture'));
  // janela da bancada central, atrás da prateleira de troféus
  const win = new THREE.Group(); win.position.set(0, 0, ROOM.back + 0.06); stations.center.add(win);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; { const g = cv.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 256), r = X.rng(5); k.addColorStop(0, '#bfe0f5'); k.addColorStop(0.5, '#fdf0d2'); k.addColorStop(0.62, '#b9cf94'); k.addColorStop(1, '#6f9155'); g.fillStyle = k; g.fillRect(0, 0, 256, 256); g.filter = 'blur(5px)'; for (let i = 0; i < 110; i++) { const y = 135 + r() * 120; g.fillStyle = ['#7fa35e', '#a9c77c', '#5d8248', '#e9b7c2', '#fff3d2'][i % 5]; g.globalAlpha = 0.6; g.beginPath(); g.arc(r() * 256, y, 6 + r() * 20, 0, 7); g.fill(); } }
  const sky = new THREE.CanvasTexture(cv); sky.colorSpace = THREE.SRGBColorSpace; const glass = add(win, plane(6.4, 7), new THREE.MeshBasicMaterial({ map: sky, color: new THREE.Color(1.25, 1.2, 1.12) }), 0, 6.2, 0, false); glass.name = 'window';
  imageTexture('window.jpg').then(t => { if (!t) return; sky.dispose(); glass.material.map = t; glass.material.color.set('#ffffff'); glass.material.needsUpdate = true; });
  for (const [w, h, x, y] of [[6.9, 0.28, 0, 9.75], [6.9, 0.28, 0, 2.65], [0.28, 7.3, -3.3, 6.2], [0.28, 7.3, 3.3, 6.2], [0.16, 7, 0, 6.2], [6.4, 0.12, 0, 7.4]]) add(win, new THREE.BoxGeometry(w, h, 0.22), mShelf, x, y, 0.05, false); fuse(win);
  function setEra(i) {
    const L = LOOK[Math.min(LOOK.length - 1, Math.max(0, i))], put = (m, t, r, bump = true, gl = false) => { m.map = t.map; m.normalMap = bump ? t.normal : null; m.roughnessMap = gl ? t.rough : null; m.roughness = r; m.needsUpdate = true; };
    const gloss = L.rough < 0.5; put(mWall, L.wall(), 0.95); put(mLow, L.low(), gloss ? 1 : L.rough, true, gloss); put(mFloor, L.floor(), gloss ? 0.95 : Math.max(0.4, L.rough), true, gloss);
    const [k, a, b] = L.top; if (k === 'marble') put(mTop, X.marble(a, b), 0.24, false); else put(mTop, k === 'wood' ? X.wood(a, { planks: 5 }) : X.plaster(a), 0.7); put(mCab, X.painted(), 0.5); put(mShelf, X.wood('#e8e0d6', { planks: 2 }), 0.55);
    mTop.color.set(k === 'marble' ? '#d3cdc6' : '#ffffff'); mCab.color.set(L.cab); mShelf.color.set(L.shelf); ctx.stage.sun.color.set(L.sun); kitchen.era = i;
  }
  const kitchen = { stations, room, win, setEra, era: -1 };
  return kitchen;
}
