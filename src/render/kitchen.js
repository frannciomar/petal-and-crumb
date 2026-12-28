import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { STATIONS, ROOM, ANCHORS, SPAN } from '../core/config.js';
import * as X from './textures.js';
import * as D from './decor.js';
import { createGarden } from './garden.js';
// Sala, bancadas, janela, prateleiras e enfeites. As máquinas e utensílios pertencem às estações.
// setEra(i) troca os acabamentos; a paleta escolhida pelo jogador (ctx.theme) entra por cima.
const N = '#eeeae4', M = '#ffffff';        // neutros: base que recebe a cor da paleta
const LOOK = [
  { wall: c => X.plaster(c || '#c9a276'), low: c => X.plaster(c || '#b98d60'), top: ['stone', '#a58d6d'], cab: '#7a5436', floor: c => X.earth(c || '#8a6748'), rough: 0.95, sun: '#ffd9a0', shelf: '#6f4a2c', cloth: '#c9a57a' },
  { wall: c => X.stone(c || '#93887a'), low: c => X.stone(c || '#857a6c'), top: ['wood', '#80552f'], cab: '#4e3421', floor: c => X.stone(c || '#6f665b', { blocks: 4 }), rough: 0.9, sun: '#ffdcae', shelf: '#4c321f', cloth: '#a04a3a' },
  { wall: c => X.plaster(c || '#d7b27a'), low: c => X.plaster(c || '#b67a4c'), top: ['wood', '#8f5a34'], cab: '#5b3622', floor: c => X.tile(c || '#a9603c', { nx: 4, ny: 4, running: false }), rough: 0.85, sun: '#ffe0b4', shelf: '#54321e', cloth: '#a5543c' },
  { wall: c => X.plaster(c || '#b9cdd2'), low: c => X.plaster(c || '#e9e3d2'), top: ['marble', '#ece5da', '#a49a90'], cab: '#d9d3c2', floor: c => X.wood(c || '#8c623c', { planks: 6 }), rough: 0.7, sun: '#ffe8c8', shelf: '#e4dcc8', cloth: '#8fabb8' },
  { wall: c => X.plaster(c || '#6f8a78'), low: c => X.tile(c || '#efeadb'), tile: '#efeadb', top: ['marble', '#efeae1', '#8d8890'], cab: '#4a2f20', floor: c => X.tile(c || '#cfc7b8', { nx: 4, ny: 4, running: false }), rough: 0.45, sun: '#ffe8c8', shelf: '#4d3121', cloth: '#9c4b46' },
  { wall: c => X.plaster(c || '#efe5c8'), low: c => X.tile(c || '#bcd3c2', { nx: 6, ny: 6, running: false }), tile: '#bcd3c2', top: ['marble', '#f2efe8', '#9a9a9a'], cab: '#e9e2cd', floor: c => X.tile(c || '#5c5a55', { nx: 4, ny: 4, running: false }), rough: 0.35, sun: '#ffeacb', shelf: '#e8e0ca', cloth: '#cf6d5e' },
  { wall: c => X.plaster(c || '#f4d9cf'), low: c => X.tile(c || '#a9d8d0', { nx: 6, ny: 6, running: false }), tile: '#a9d8d0', top: ['marble', '#f7f3ec', '#d8c2ba'], cab: '#f5efe2', floor: c => X.tile(c || '#e9dcc7', { nx: 4, ny: 4, running: false }), rough: 0.3, sun: '#fff0d8', shelf: '#f7f0e2', cloth: '#f0a69c' },
  { wall: c => X.plaster(c || '#e8d5cb'), low: c => X.tile(c || '#f6efe9'), tile: '#f6efe9', top: ['marble', '#efebe6', '#85797a'], cab: '#5f7466', floor: c => X.wood(c || '#b98b5f', { planks: 6 }), rough: 0.22, sun: '#ffe8cc', shelf: '#9a6638', cloth: '#d9a89c' }
];
// cores de fábrica de uma época, para o livro desenhar a miniatura da cozinha
export const eraColors = i => { const L = LOOK[Math.min(7, Math.max(0, i))]; return { wall: ['#c9a276', '#93887a', '#d7b27a', '#b9cdd2', '#6f8a78', '#efe5c8', '#f4d9cf', '#e8d5cb'][i], tile: L.tile || ['#b98d60', '#857a6c', '#b67a4c', '#e9e3d2'][i], floor: ['#8a6748', '#6f665b', '#a9603c', '#8c623c', '#cfc7b8', '#5c5a55', '#e9dcc7', '#b98b5f'][i], cabinet: L.cab, counter: L.top[1], shelf: L.shelf, accent: '#e08a9b', utensil: '#e6cfc4', metal: i < 3 ? '#5a4a3c' : '#d9a548', textile: L.cloth }; };
const HOLE = { x: 3.13, y0: 2.87, y1: 9.53, d: 0.8 };     // vão da janela na parede do centro e a profundidade dele
const EXT = 9, HALF = SPAN / 2, OPEN = 3.65, BACK = ROOM.back;
export function createKitchen(ctx) {
  const { scene, mats, theme } = ctx, stations = {}, room = new THREE.Group(), low = ctx.settings.quality === 'low'; room.name = 'room'; scene.add(room);
  const plane = (w, h) => new THREE.PlaneGeometry(w, h), std = p => new THREE.MeshStandardMaterial(p), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cyl = (a, b, h, n = low ? 8 : 16, o = false) => new THREE.CylinderGeometry(a, b, h, n, 1, o);
  const rbox = (a, b, c, r = 0.05) => low ? box(a, b, c) : new RoundedBoxGeometry(a, b, c, 2, r);
  const uv = (g, sx, sy) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * sx, a.getY(i) * sy); return g; };
  const led = { value: 0 };
  // luz do lugar: quinas, vão sob a prateleira e pé dos armários escurecem; a luz se concentra na bancada. No tampo entram a sombra de contato e a farinha espalhada.
  // uLed: fita de luz quente sob as prateleiras, só na cozinha atual
  const placed = (m, top) => { const cu = ctx.stage.contact.uniforms, fl = top ? { value: X.flour().map } : null; m.onBeforeCompile = s => { s.uniforms.uLed = led; if (top) Object.assign(s.uniforms, cu, { tFlour: fl });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp; varying vec2 vWp; varying float vSy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position; vWp = (modelMatrix * vec4(position, 1.0)).xz; vSy = abs(modelMatrix[3].x) < 1.0 ? 4.7 : 4.0;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp; varying vec2 vWp; varying float vSy; uniform float uLed;' + (top ? ' uniform sampler2D tContact, tFlour; uniform vec4 uContact; uniform float uContactK; float vFl = 0.0;' : ''))
        .replace('#include <map_fragment>', '#include <map_fragment>' + (top ? '\n{ vec2 q = vWp * 0.115; vFl = texture2D(tFlour, q).r * smoothstep(0.5, 1.9, length(vLp.xz * vec2(0.62, 0.85) - vec2(0.0, 0.2))) * step(-0.05, vLp.y) * 0.62; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.9, 0.82), vFl); }' : ''))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>' + (top ? '\nroughnessFactor = mix(roughnessFactor, 0.95, vFl);' : ''))
        .replace('#include <aomap_fragment>', `#include <aomap_fragment>
{ vec3 p = vLp; float o = 1.0, wall = smoothstep(-3.3, -3.5, p.z), under = vSy - 0.2 - p.y, near = smoothstep(4.6, 3.4, abs(p.x));
  o *= 1.0 - 0.6 * wall * exp(-abs(p.y) / 0.55) * step(-0.4, p.y); o *= 1.0 - 0.5 * (1.0 - wall) * step(-0.45, p.y) * step(p.y, 0.05) * exp(-(p.z + 3.55) / 0.6);
  o *= 1.0 - (0.62 - 0.5 * uLed) * wall * step(0.0, under) * exp(-under / 0.75) * near;
  float g = mix(1.0, 0.6, smoothstep(-1.0, -9.0, p.y)) * mix(1.0, 0.62, smoothstep(6.0, 12.5, p.y)) * mix(1.0, 0.9, wall);
  ${top ? 'vec2 c = (vWp - uContact.xy) * uContact.z + 0.5; if (vLp.y > -0.05 && c.x > 0.0 && c.x < 1.0 && c.y > 0.0 && c.y < 1.0) { float k = texture2D(tContact, c).r * uContactK; o *= 1.0 - 0.74 * k; }' : ''}
  vec3 ao = pow(vec3(o), vec3(0.85, 1.0, 1.1)) * g; reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; reflectedLight.directDiffuse *= mix(vec3(1.0), ao, 0.8); reflectedLight.directSpecular *= mix(1.0, o, 0.7); reflectedLight.indirectDiffuse *= 1.0 + 0.45 * wall * step(0.0, p.y) + 0.5 * wall * smoothstep(5.6, 8.0, p.y) + 0.35 * (1.0 - wall) * step(p.y, -0.5);
  reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.76, 0.5) * uLed * near * (wall * step(0.0, under) * exp(-under * 0.95) * 0.62 + (1.0 - wall) * step(-0.05, p.y) * step(p.y, 0.4) * exp(-(p.z + 3.5) / 1.1) * 0.2);
  ${top ? '#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect *= ao * (1.0 - vFl); clearcoatSpecularDirect *= o * (1.0 - vFl);\n#endif\n' : ''} }`); }; const key = 'lugar2' + (top ? 1 : 0); m.customProgramCacheKey = () => key; return m; };
  const nz = (m, k) => { m.normalScale = new THREE.Vector2(k, k); return m; }, tex = D.atlas(low);
  const mWall = placed(nz(std(), 0.45)), mLow = placed(nz(std(), 0.5)), mFloor = placed(nz(std(), 0.7)), mTop = placed(nz(mats.make({ clearcoat: 0.5, clearcoatRoughness: 0.1 }), 0.4), true), mCab = placed(nz(std({ roughness: 0.5 }), 0.35)), mShelf = placed(nz(std({ roughness: 0.55 }), 0.5)), mBrass = mats.gold({ roughness: 0.35, side: THREE.DoubleSide }), mDark = std({ color: '#191412', roughness: 1 }), mCeil = std({ color: '#cbb9a6', roughness: 1 });
  const mDeco = std({ vertexColors: true, roughness: 0.62, side: THREE.DoubleSide }), mPics = std({ map: tex, roughness: 0.5 }), mCloth = std({ map: tex, roughness: 0.95, side: THREE.DoubleSide }), mGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd9a0').multiplyScalar(3) });
  // desenho da parede e do tampo medido no mundo, para não haver emenda entre as três áreas
  const span = (g, x0, div) => { const a = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < a.count; i++) u.setX(i, (a.getX(i) + x0) / div); return g; };
  const add = (p, g, m, x = 0, y = 0, z = 0, cast = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; p.add(o); return o; };
  const fl = add(room, uv(plane(52, 32), 8.67, 5), mFloor, 0, ROOM.floor, 9, false); fl.rotation.x = -Math.PI / 2;
  const ce = add(room, plane(52, 32), mCeil, 0, ROOM.ceil, 9, false); ce.rotation.x = Math.PI / 2;
  // porta de armário: painel recuado com moldura chanfrada
  const door = (p, w, h, x, y, z, b = 0.36) => { add(p, uv(box(w, h, 0.1), w / 4, h / 4), mCab, x, y, z); add(p, D.moulding(w, h, b, 0.1), mCab, x, y, z + 0.05); };
  // puxador: barra com dois pés
  const bar = (p, x, y, z, len, vert) => { const r = 0.045, m = add(p, cyl(r, r, len, low ? 6 : 12), mBrass, x, y, z + 0.17, !low); if (!vert) m.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const d = s * (len / 2 - 0.14), f = add(p, cyl(r * 0.8, r * 1.25, 0.17, low ? 5 : 10), mBrass, x + (vert ? 0 : d), y + (vert ? d : 0), z + 0.085, !low); f.rotation.x = -Math.PI / 2; } };
  const CROWN = [[BACK, 12.2], [BACK + 0.62, 12.2], [BACK + 0.62, 12.05], [BACK + 0.5, 11.98], [BACK + 0.34, 11.72], [BACK + 0.16, 11.55], [BACK + 0.16, 11.38], [BACK, 11.34]], RAIL = [[BACK, 6.2], [BACK + 0.2, 6.2], [BACK + 0.2, 6.12], [BACK + 0.12, 6.06], [BACK + 0.12, 5.92], [BACK, 5.88]];
  const NOSE = low ? [[-3.55, 0], [3.27, 0], [3.35, -0.08], [3.35, -0.3], [3.25, -0.4], [2.8, -0.4]] : [[-3.55, 0], [3.2, 0], [3.29, -0.025], [3.345, -0.08], [3.36, -0.16], [3.34, -0.25], [3.28, -0.29], [3.28, -0.36], [3.2, -0.4], [2.8, -0.4]];
  const lampOld = [], lampNew = [];
  // trecho de parede, tampo e molduras corridas entre x0 e x1
  function run(p, x0, x1, gx) { const w = x1 - x0, cx = (x0 + x1) / 2, o = { wx: gx, div: 5 };
    // pedaço de parede com o desenho medido no mundo; no centro, a parede contorna o vão da janela
    const wall = (a, b, y0, y1, m, div, z, base) => { const q = plane(b - a, y1 - y0), P = q.attributes.position, t = q.attributes.uv; for (let i = 0; i < P.count; i++) t.setXY(i, (P.getX(i) + (a + b) / 2 + gx) / div, (P.getY(i) + (y0 + y1) / 2 - base) / div); add(p, q, m, (a + b) / 2, (y0 + y1) / 2, z, false); };
    if (gx || x1 - x0 > SPAN + 0.1) { wall(x0, x1, 6, 15, mWall, 5, BACK, 6); wall(x0, x1, -9, 6, mLow, 4, BACK + 0.02, -9); }
    else { const H = HOLE; wall(x0, -H.x, 6, 15, mWall, 5, BACK, 6); wall(H.x, x1, 6, 15, mWall, 5, BACK, 6); wall(-H.x, H.x, H.y1, 15, mWall, 5, BACK, 6); wall(x0, -H.x, -9, 6, mLow, 4, BACK + 0.02, -9); wall(H.x, x1, -9, 6, mLow, 4, BACK + 0.02, -9); wall(-H.x, H.x, -9, H.y0, mLow, 4, BACK + 0.02, -9); }
    add(p, D.sweep(CROWN, x0, x1, { ...o, soft: true }), mCab, 0, 0, 0, false); for (const [a, b] of gx ? [[x0, x1]] : [[x0, -3.5], [3.5, x1]]) add(p, D.sweep(RAIL, a, b, o), mShelf, 0, 0, 0, false); add(p, D.sweep(NOSE, x0, x1, { ...o, soft: true }), mTop); add(p, D.sweep([[-3.58, 0.3], [-3.46, 0.3], [-3.43, 0.27], [-3.43, 0]], x0, x1, o), mTop);
    add(p, D.sweep([[2.95, -0.4], [3.16, -0.4], [3.14, -0.47], [3.04, -0.55], [3.0, -0.62]], x0, x1, o), mCab, 0, 0, 0, false); add(p, D.sweep([[3.0, -8.0], [3.07, -8.03], [3.07, -8.14], [2.4, -8.14], [2.4, -9]], x0, x1, o), mDark, 0, 0, 0, false); }
  for (const id in STATIONS) {
    const S = STATIONS[id], g = stations[id] = new THREE.Group(); g.name = id; g.position.set(...S.pos); g.rotation.y = S.yaw; scene.add(g); g.updateMatrixWorld();
    const c = id === 'center', end = id === 'left' ? -1 : id === 'right' ? 1 : 0, gx = g.position.x, sy = ANCHORS[id].shelfY, fx = new THREE.Group(); fx.name = 'fixture'; g.add(fx); run(fx, -HALF, HALF, gx);
    // montantes entre os vãos; nas emendas, uma pilastra com painel (só o centro desenha a moldura) e nas pontas uma estreita
    const w = HALF - OPEN; for (const s of [-1, 1]) { const x = s * (OPEN + w / 2); add(fx, uv(box(w, 7.5, 6.2), w / 4, 2), mCab, x, -4.3, -0.1); if (end === s) add(fx, D.moulding(w - 0.1, 6.7, 0.1, 0.07), mCab, x, -4.35, 3.0, false); else if (c) add(fx, D.moulding(1.12, 6.7, 0.14, 0.07), mCab, s * HALF, -4.35, 3.0, false); }
    add(fx, box(7.3, 1.3, 6.2), mCab, 0, -7.4, -0.12); add(fx, box(7.3, 7.6, 0.1), mDark, 0, -4.2, -3.1, false); add(fx, box(7.3, 0.2, 6.2), mCab, 0, -0.5, -0.2, false);
    if (ANCHORS[id].drawer) { add(fx, box(7.3, 4.1, 6.2), mCab, 0, -4.7, -0.2); for (const y of [-3.7, -5.7]) { door(fx, 7, 1.75, 0, y, 2.96, 0.22); bar(fx, 0, y, 3.02, 1.8, false); } }
    // prateleira alta: tampo em shelfY, com filete na borda e mãos-francesas. No centro não há: a janela fica livre.
    if (!c) { const sw = 7.4; add(fx, rbox(sw, 0.2, 2.1), mShelf, 0, sy - 0.1, -2.5); add(fx, box(sw - 0.3, 0.12, 0.08), mShelf, 0, sy - 0.25, -1.62, false); for (const x of [-3.1, 3.1]) add(fx, D.corbel(0.15, 1.5, 0.9, low ? 4 : 8), mShelf, x, sy - 0.2, -3.57); }
    deco(id, fx); lamps(fx); if (end) wing(g, end, gx);
  }
  function lamps(fx) {
    const n = low ? 14 : 30, A = [], G = [], B = [], H = [], v = (l, q, x, y, z) => l.push(D.flat(q).translate(x, y, z)), Z = 0.6;
    // hoje: cúpula esmaltada com colarinho e bulbo
    v(B, cyl(0.03, 0.03, 3.4, 5), 0, 13.2, Z); v(B, cyl(0.3, 0.34, 0.12, n), 0, 14.9, Z); v(B, D.lathe([[1.16, 0], [1.13, 0.05], [0.98, 0.36], [0.68, 0.66], [0.3, 0.84], [0.17, 0.92], [0.17, 1.12], [0.08, 1.2]], n), 0, 10.36, Z); v(H, new THREE.SphereGeometry(0.32, low ? 8 : 14, low ? 6 : 10), 0, 10.62, Z);
    // antes da eletricidade: aro de ferro com velas
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, k = cyl(0.02, 0.02, 2.0, 4); k.rotateZ(0.495).rotateY(-a).translate(Math.cos(a) * 0.475, 11.38, Math.sin(a) * 0.475 + Z); A.push(D.flat(k)); } v(A, cyl(0.03, 0.03, 2.8, 5), 0, 13.6, Z); { const r = new THREE.TorusGeometry(0.95, 0.055, low ? 4 : 8, n); r.rotateX(Math.PI / 2); v(A, r, 0, 10.5, Z); }
    for (let i = 0; i < 6; i++) { const a = i * 1.047, x = Math.cos(a) * 0.95, z = Math.sin(a) * 0.95 + Z; v(A, cyl(0.13, 0.05, 0.1, low ? 6 : 12), x, 10.58, z); v(G, cyl(0.055, 0.06, 0.34, low ? 5 : 10), x, 10.78, z); v(G, new THREE.ConeGeometry(0.05, 0.17, low ? 5 : 8), x, 11.03, z); }
    for (const [l, m, set] of [[A, mBrass, lampOld], [G, mGlow, lampOld], [B, mBrass, lampNew], [H, mGlow, lampNew]]) { const o = add(fx, D.join(l), m, 0, 0, 0, false); o.name = 'lamp'; set.push(o); }
  }
  // enfeites da parede alta, longe do alcance do dedo
  function deco(id, fx) {
    const V = [], P = [], put = (l, q, x, y, z, s = 1) => { q = D.flat(q); if (s !== 1) q.scale(s, s, s); l.push(q.translate(x, y, z)); }, z0 = BACK + 0.01;
    const pict = (i, x, y, w, h) => { put(P, D.cell(plane(w - 0.16, h - 0.16), D.CELL.print(i)), x, y, z0 + 0.03); add(fx, D.moulding(w, h, 0.16, 0.13), mShelf, x, y, z0, false); };
    if (id === 'left') {          // prateleirinha de pratos pintados e duas heras
      const y = 7.7; add(fx, box(6.2, 0.12, 0.66), mShelf, 0, y, BACK + 0.33); add(fx, box(6.2, 0.05, 0.05), mShelf, 0, y + 0.3, BACK + 0.6, false); for (const x of [-3.05, -1, 1, 3.05]) add(fx, box(0.05, 0.3, 0.05), mShelf, x, y + 0.17, BACK + 0.6, false); for (const x of [-2.5, 2.5]) add(fx, D.corbel(0.12, 0.5, 0.5, 4), mShelf, x, y - 0.06, BACK);
      [-1.5, 0, 1.5].forEach((x, i) => { const r = i === 1 ? 0.78 : 0.62; put(P, D.plate(i, r, low).rotateX(-0.12), x, y + 0.06 + r, BACK + 0.26); });
      for (const [x, s] of [[-2.6, 3], [2.6, 8]]) { put(V, D.pot('#e9e0d0', low), x, y + 0.06, BACK + 0.3, 0.9); put(V, D.plant('ivy', s, low), x, y + 0.42, BACK + 0.36, 1.1); }
    } else if (id === 'right') {  // duas gravuras e o relógio
      pict(0, -2.35, 8.35, 1.5, 2.06); pict(1, 2.35, 8.35, 1.5, 2.06); const r = 0.86, y = 8.5; put(P, D.cell(new THREE.CircleGeometry(r, low ? 18 : 36), D.CELL.clock, 4), 0, y, z0 + 0.05); add(fx, new THREE.TorusGeometry(r, 0.09, low ? 5 : 10, low ? 18 : 40), mBrass, 0, y, z0 + 0.05, false);
      const d = new Date(), h = (d.getHours() % 12 + d.getMinutes() / 60) / 12, m = d.getMinutes() / 60; for (const [k, l, w, z] of [[h, 0.44, 0.07, 0.08], [m, 0.66, 0.045, 0.1]]) { const q = box(w, l, 0.015).translate(0, l / 2 - 0.06, 0); q.rotateZ(-k * Math.PI * 2); put(V, D.tinted(q, '#3a2a22'), 0, y, z0 + z); }
    } else for (const [x, k, s, col] of [[-2.55, 'flower', 5, '#c9805c'], [2.5, 'herb', 12, '#efe6d6']]) { put(V, D.pot(col, low), x, 2.88, BACK + 0.46); put(V, D.plant(k, s, low), x, 3.18, BACK + 0.46); }
    if (id === 'center') {        // estante de livro: base com beirada e encosto, junto à parede
      const [bx, , bz] = ANCHORS.center.book; add(fx, box(1.75, 0.1, 0.62), mShelf, bx, 0.05, bz + 0.12); add(fx, box(1.75, 0.13, 0.07), mShelf, bx, 0.15, bz + 0.4); for (const s of [-1, 1]) add(fx, box(0.09, 0.09, 0.09), mBrass, bx + s * 0.78, 0.26, bz + 0.4, false); }
    if (V.length) add(fx, D.join(V), mDeco, 0, 0, 0, false).name = 'deco'; if (P.length) add(fx, D.join(P), mPics, 0, 0, 0, false).name = 'pics';
    const rug = D.cell(plane(7.4, 2.9), D.CELL.rug); rug.rotateX(-Math.PI / 2); add(fx, rug, mCloth, 0, ROOM.floor + 0.02, 5.4, false).name = 'rug';
  }
  // ponta da sala: armários, guarda-louça sobre a bancada e parede lateral
  function wing(g, e, gx) {
    const W = new THREE.Group(); W.name = 'wing'; g.add(W); const a = HALF, b = HALF + EXT, V = [], P = []; run(W, e < 0 ? -b : a, e < 0 ? -a : b, gx); add(W, box(EXT, 7.5, 6.2), mCab, e * (a + EXT / 2), -4.3, -0.1);
    for (let i = 0; i < 4; i++) { const x = e * (a + 1.2 + i * 2.2); door(W, 2.05, 1.5, x, -1.5, 3.02, 0.2); bar(W, x, -1.5, 3.08, 0.9, false); door(W, 2.05, 5.0, x, -5.0, 3.02, 0.3); bar(W, x + (i % 2 ? -0.82 : 0.82) * e, -3.6, 3.15, 1.0, true); }
    const side = add(W, uv(plane(14, 24), 14 / 5, 24 / 5), mWall, e * (b - 0.02), 3, 3.4, false); side.rotation.y = -e * Math.PI / 2;
    // guarda-louça: três prateleiras, cornija e louça de enfeite. À esquerda não faz sombra: o sol vem daquele lado.
    const w = 4.6, x = e * (a + 0.75 + w / 2), d = 1.35, zb = BACK + 0.03, H = 5.5, c = (q, m, X, Y, Z, s = true) => add(W, q, m, x + X, Y, Z, s && e > 0);
    c(box(w, H, 0.06), mCab, 0, H / 2, zb + 0.16, false); for (const s of [-1, 0, 1]) c(box(0.14, H, d), mCab, s * (w / 2 - 0.07), H / 2, zb + d / 2); for (const y of [0.09, 1.9, 3.65, H - 0.07]) c(box(w - 0.04, 0.13, d - 0.06), mShelf, 0, y, zb + d / 2 - 0.02);
    c(D.sweep([[0, 0.36], [d + 0.3, 0.36], [d + 0.3, 0.28], [d + 0.16, 0.16], [d + 0.08, 0], [0, 0]], -w / 2 - 0.12, w / 2 + 0.12, { soft: true, caps: true }), mCab, 0, H, zb); c(D.moulding(w, H, 0.12, 0.05), mCab, 0, H / 2, zb + d);
    const put = (l, q, X, Y, Z = zb + 0.72) => l.push(D.flat(q).translate(x + X, Y, Z)), n = low ? 12 : 24, turn = (s, pts, col) => D.tinted(D.lathe(pts.map(p => [p[0] * s, p[1] * s]), n), col), bowl = (s, col) => turn(s, [[0.001, 0], [0.18, 0], [0.2, 0.05], [0.33, 0.17], [0.42, 0.32], [0.45, 0.365], [0.425, 0.37], [0.39, 0.32], [0.3, 0.17], [0.15, 0.07], [0.001, 0.06]], col), vase = (s, col) => turn(s, [[0.001, 0], [0.2, 0], [0.24, 0.06], [0.295, 0.17], [0.32, 0.29], [0.312, 0.42], [0.27, 0.56], [0.19, 0.67], [0.135, 0.74], [0.125, 0.79], [0.145, 0.85], [0.17, 0.89], [0.14, 0.89], [0.105, 0.8]].filter((_, i) => !low || i < 2 || i % 2), col);
    for (const [i, X, Y, r] of [[0, -1.6, 1.97, 0.58], [1, -0.62, 1.97, 0.46], [2, 1.15, 3.72, 0.66], [3, -1.15, 3.72, 0.66]]) put(P, D.plate(i, r, low).rotateX(-0.14), X, Y + r, zb + 0.42);
    for (const [q, X, Y] of [[bowl(1.25, '#f2e9da'), -1.2, 0.16], [bowl(1.1, '#e9b8b4'), -1.2, 0.4], [bowl(0.95, '#f2e9da'), -1.2, 0.6], [vase(1.2, '#b9cbc4'), 0.75, 1.97], [vase(0.9, '#f0e6d6'), 1.65, 1.97]]) put(V, q, X, Y);
    for (let i = 0; i < 7; i++) { const h = 0.95 + (i * 37 % 5) * 0.07; put(V, D.tinted(box(0.17, h, 0.62), ['#a5524a', '#e6d8bd', '#6b8578', '#c9974f', '#7a5a72', '#d9c4b0', '#8c5a40'][i]), 0.34 + i * 0.19, 0.16 + h / 2, zb + 0.6); }
    put(V, D.pot('#e9e0d0', low, 1.1), 1.6, H + 0.36, zb + 0.8); put(V, D.plant('ivy', 21, low).scale(1.2, 1.2, 1.2), 1.6, H + 0.8, zb + 1.0); add(W, D.join(V), mDeco, 0, 0, 0, false).name = 'deco'; add(W, D.join(P), mPics, 0, 0, 0, false).name = 'pics'; fuse(W);
  }
  // tudo que é fixo e do mesmo material vira uma malha só. No Baixo, até o que não faz sombra se junta ao que faz.
  function fuse(g) { const by = new Map(); for (const o of [...g.children]) { if (!o.isMesh || o.name || o.children.length) continue; const k = o.material.uuid + (low || o.castShadow); (by.get(k) || by.set(k, []).get(k)).push(o); }
    for (const l of by.values()) { const m = new THREE.Mesh(D.join(l.map(o => { o.updateMatrix(); return D.flat(o.geometry).applyMatrix4(o.matrix); })), l[0].material); m.castShadow = l.some(o => o.castShadow); m.receiveShadow = true; l.forEach(o => { o.removeFromParent(); o.geometry.dispose(); }); g.add(m); } }
  for (const id in stations) fuse(stations[id].getObjectByName('fixture'));
  // janela da bancada central
  const win = new THREE.Group(); win.name = 'window'; win.position.set(0, 0, BACK + 0.04); stations.center.add(win);
  // o exterior é uma cena à parte (render/garden.js); o vidro fica no fundo do vão
  let garden, gardenQ, dress = null; const plantGarden = () => { if (garden) { garden.glass.removeFromParent(); garden.dispose(); } gardenQ = ctx.settings.quality; garden = createGarden(ctx, { x0: -HOLE.x, x1: HOLE.x, y0: HOLE.y0, y1: HOLE.y1, z: BACK - HOLE.d }); garden.glass.position.z -= win.position.z; win.add(garden.glass); if (dress) garden.setEra(...dress); }; plantGarden();
  ctx.events.on('quality', () => { if (gardenQ !== ctx.settings.quality) plantGarden(); });
  // vão na parede: ombreiras, verga e soleira
  { const d = HOLE.d + 0.06, z = -d / 2 + 0.02, h = HOLE.y1 - HOLE.y0, cy = (HOLE.y0 + HOLE.y1) / 2; for (const s of [-1, 1]) { const q = add(win, plane(d, h), mShelf, s * HOLE.x, cy, z, false); q.rotation.y = -s * Math.PI / 2; } for (const [y, r] of [[HOLE.y1, Math.PI / 2], [HOLE.y0, -Math.PI / 2]]) { const q = add(win, plane(HOLE.x * 2, d), mShelf, 0, y, z, false); q.rotation.x = r; } }
  // guarnição, folhas com travessas finas, peitoril e cornija
  add(win, D.moulding(7.1, 7.5, 0.42, 0.24), mShelf, 0, 6.2, 0, false); for (const s of [-1, 1]) { add(win, D.moulding(3.16, 6.72, 0.16, 0.1), mShelf, s * 1.565, 6.2, -HOLE.d + 0.06, false); add(win, box(0.06, 6.5, 0.07), mShelf, s * 1.57, 6.2, -HOLE.d + 0.06, false); } for (const y of [4.5, 7.95]) add(win, box(6.2, 0.07, 0.07), mShelf, 0, y, -HOLE.d + 0.06, false);
  add(win, D.sweep([[-0.02, 0.12], [0.78, 0.12], [0.84, 0.06], [0.84, 0.0], [0.7, -0.05], [0.16, -0.06], [0.12, -0.26], [-0.02, -0.28]], -3.85, 3.85, { caps: true }), mShelf, 0, 2.76, 0); add(win, D.sweep([[-0.02, 0.42], [0.62, 0.42], [0.62, 0.34], [0.44, 0.2], [0.34, 0.02], [-0.02, 0]], -3.8, 3.8, { soft: true, caps: true }), mShelf, 0, 9.95, 0, false);
  { const q = [], n = low ? 14 : 30, tie = t => t < 0.62 ? 1 - 0.62 * Math.sin(t / 0.62 * Math.PI / 2) ** 2 : 0.38 + 0.3 * (t - 0.62) / 0.38; for (const s of [-1, 1]) q.push(D.drape(9.75, 4.95, t => s < 0 ? [-3.72, -3.72 + 1.5 * tie(t)] : [3.72 - 1.5 * tie(t), 3.72], { cols: n, rows: low ? 4 : 9, waves: 5, amp: 0.07 }).translate(0, 0, 0.36)); q.push(D.drape(9.9, 9.4, () => [-3.78, 3.78], { cols: low ? 32 : 84, rows: 2, waves: 14, amp: 0.05, hem: k => Math.abs(Math.sin(k * Math.PI * 7)) * 0.3 }).translate(0, 0, 0.5)); add(win, D.join(q), mCloth, 0, 0, 0, false).name = 'drape'; for (const s of [-1, 1]) add(win, box(0.7, 0.13, 0.26), mBrass, s * 3.44, 6.78, 0.36, false); }
  fuse(win);
  function put(m, t, r, bump = true, gl = false, like = t) { m.map = t.map; m.normalMap = bump ? like.normal : null; m.roughnessMap = gl ? like.rough : null; m.roughness = r; m.needsUpdate = true; }
  function setEra(i) {
    i = Math.min(LOOK.length - 1, Math.max(0, i)); const L = LOOK[i], gloss = L.rough < 0.5, T = theme, wall = T.color('wall'), tile = T.color('tile'), floor = T.color('floor'), counter = T.color('counter'), shape = T.choice.shape;
    put(mWall, L.wall(wall && N), 0.95); mWall.color.set(wall || M); mCeil.color.set(wall || '#cbb9a6'); if (wall) mCeil.color.lerp(new THREE.Color(M), 0.35);
    // azulejo: a cor vai pintada na textura, para o rejunte continuar claro; relevo e brilho são os mesmos em qualquer cor
    if (shape !== 'era') { put(mLow, X.tileShape(shape, tile || L.tile || '#efe6d6'), 1, true, true, X.tileShape(shape)); mLow.color.set(M); }
    else if (gloss) { put(mLow, L.low(tile), 1, true, true, L.low()); mLow.color.set(M); } else { put(mLow, L.low(tile && N), L.rough); mLow.color.set(tile || M); }
    put(mFloor, L.floor(floor && N), gloss ? 0.95 : Math.max(0.4, L.rough), true, gloss); mFloor.color.set(floor || M);
    const [k, a, b] = L.top; if (k === 'marble') put(mTop, X.marble(counter ? '#fbf9f6' : a, b), 0.24, false); else put(mTop, k === 'wood' ? X.wood(counter ? N : a, { planks: 5 }) : X.plaster(counter ? N : a), 0.7); put(mCab, X.painted(), 0.5); put(mShelf, X.wood('#e8e0d6', { planks: 2 }), 0.55);
    mTop.color.set(counter || M); if (k === 'marble') mTop.color.multiply(new THREE.Color('#d3cdc6')); mCab.color.set(T.color('cabinet', L.cab)); mShelf.color.set(T.color('shelf', L.shelf)); mBrass.color.set(T.color('metal', i < 3 ? '#5a4a3c' : '#d9a548')); mCloth.color.set(T.color('textile', L.cloth)); ctx.stage.sun.color.set(L.sun);
    led.value = i >= 7 ? 1 : 0; dress = [i, L.sun]; garden.setEra(...dress); for (const o of lampOld) o.visible = i < 5; for (const o of lampNew) o.visible = i >= 5; kitchen.era = i;
  }
  ctx.events.on('theme', () => { setEra(kitchen.era); ctx.stage.renderer.shadowMap.needsUpdate = true; });
  const kitchen = { stations, room, win, get garden() { return garden; }, setEra, era: -1 };
  return kitchen;
}
