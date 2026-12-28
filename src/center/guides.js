import * as THREE from 'three';
import { TAU, clamp, wrapPi, rho, domeOf } from './shape.js';
import { TIPS, Sink, addStroke } from './pipe.js';
import { layersHeight } from './view.js';
import { tierRadius } from '../core/cake.js';
// Guias: mostram antes o que a ferramenta vai fazer. Anel de mira, linha de corte, círculo de marcas iguais e ímã suave (centro, borda, marcas).
const GOLD = '#ffc04d', OK = '#5fe07c', NO = '#ff5a45';
export function createGuides(K) {
  const { ctx, V, top, S } = K, C = ctx.cake, UP = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), g = new THREE.Group(); g.name = 'guides'; top.add(g);
  const mat = o => new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.9, side: THREE.DoubleSide, toneMapped: false, depthWrite: false, ...o }), mk = (geo, m, order = 40) => { const o = new THREE.Mesh(geo, m); o.visible = false; o.renderOrder = order; o.raycast = () => {}; g.add(o); return o; };
  const aim = mk(new THREE.RingGeometry(0.9, 1, 48).rotateX(-Math.PI / 2), mat({ depthTest: false })), pip = mk(new THREE.CircleGeometry(0.03, 16).rotateX(-Math.PI / 2), mat({ depthTest: false })), band = mk(new THREE.BufferGeometry(), mat({ opacity: 0.95 }), 6); band.frustumCulled = false;
  const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.028, 14).rotateX(-Math.PI / 2), mat({ color: '#ffffff', opacity: 0.95 }), 64); dots.visible = false; dots.raycast = () => {}; dots.frustumCulled = false; dots.renderOrder = 6; g.add(dots); const colA = new THREE.Color('#ff8a1f'), colB = new THREE.Color('#2fbf55');
  let ghost = null, gkey = '', bkey = '', dkey = '', ring = null, ver = 0; ctx.events.on('cake:change', () => ver++);
  const polar = c => [Math.hypot(c.x, c.z), Math.atan2(c.x, c.z)], pull = (d, w) => Math.abs(d) >= w ? d : d * (d / w) ** 2, shapeOf = t => C.data.tiers[Math.max(0, t)]?.shape || 'round';
  // tamanho do que vai ser posto: decide a distância da borda e quantas marcas cabem
  const sizeOf = (k, it) => k === 'bag' ? (TIPS[K.st.nozzle] || TIPS.star).size * 1.25 : k === 'berries' ? 0.14 : (it?.size || 0.5) * 0.5;
  // peças já postas no mesmo círculo: as marcas seguem a primeira e repetem o passo das duas últimas
  function placed(k, tier, y, r) { const l = k === 'bag' ? C.data.piping.filter(p => p.pts.length === 1 && p.nozzle === K.st.nozzle).map(p => p.pts[0]) : k === 'berries' ? C.data.sprinkles.filter(s => s.type === 'berries').flatMap(s => s.pts) : C.data.adorns.map(a => a.pos); return l.filter(p => Math.abs(p[1] - y) < 0.12 && Math.abs(Math.hypot(p[0], p[2]) - r) < 0.09).map(p => Math.atan2(p[0], p[2])); }
  function circle(k, tier, near, it) {
    const T = C.data.tiers, s = sizeOf(k, it), sh = shapeOf(tier); let l; if (tier < 0) l = T[0] ? [tierRadius(T[0]) + s * 0.9] : []; else { const R = tierRadius(T[tier]), up = T[tier + 1]; l = [R - s - 0.05]; if (up) { l.push(tierRadius(up) + s * 0.9 + 0.01); if (l[0] - l[1] < s * 0.6) l = [(l[0] + l[1]) / 2]; } } l = l.filter(r => r > s * 1.2); if (!l.length) return null;
    const r = near == null ? l[0] : l.reduce((a, b) => Math.abs(b - near) < Math.abs(a - near) ? b : a), y = K.topAt(0.01, r)?.y ?? 0, on = placed(k, tier, tier < 0 ? 0 : y, r); let n = Math.max(4, Math.floor(TAU * r / (s * (k === 'adorn' ? 2.5 : 2.2)) / 4) * 4), base = on[0] ?? 0; if (on.length > 1) { const d = Math.abs(wrapPi(on[on.length - 1] - on[on.length - 2])); if (d > 0.08) n = clamp(Math.round(TAU / d), 3, 64); } n = Math.min(64, n); return { k, tier, r, n, base, sh };
  }
  function drawRing(c, hot) {
    ring = c; const key = c ? [c.k, c.tier, c.r.toFixed(3), c.n, c.base.toFixed(3), hot, ver].join() : ''; dots.visible = !!c; if (!c || key === dkey) return; dkey = key;
    for (let i = 0; i < c.n; i++) { const a = c.base + i / c.n * TAU, r = c.r * rho(c.sh, a), x = Math.sin(a) * r, z = Math.cos(a) * r, f = K.topAt(x, z), y = f && f.tier === c.tier ? f.y : -9; M4.makeScale(i === hot ? 2 : 1, 1, i === hot ? 2 : 1).setPosition(x, y + 0.014, z); dots.setMatrixAt(i, M4); dots.setColorAt(i, i === hot ? colB : colA); } dots.count = c.n; dots.instanceMatrix.needsUpdate = true; dots.instanceColor.needsUpdate = true;
  }
  const api = {
    // ímã: muda o ponto c de leve para o centro, o círculo ou a marca mais próxima. Longe deles, nada muda.
    snap(c, k, { it, start = true, hold } = {}) {
      if (!C.data.tiers.length) return null; if (c.side) { if (k === 'bag') { const l = C.data.piping.filter(p => p.tier === c.tier && Math.hypot(...[p.pts[0][0], p.pts[0][2]]) > C.data.tiers[Math.max(0, c.tier)].r).at(-1); if (l && Math.abs(l.pts[0][1] - c.y) < 0.09) c.y = l.pts[0][1] + pull(c.y - l.pts[0][1], 0.09); } drawRing(null); return null; }
      let [r, a] = polar(c), hit = null; const s = sizeOf(k, it), cr = circle(k, c.tier, r, it), covered = V.tiers[c.tier + 1], mid = Math.max(0.1, s * 0.5); if (hold?.da) a += hold.da;
      if (!covered && c.tier >= 0 && r < mid) { r = pull(r, mid); hit = 'center'; } else if (cr) { const R = cr.r * rho(cr.sh, a), w = Math.min(0.13, Math.max(0.07, s * 0.45)); if (Math.abs(r - R) < w) { r = R + (k === 'berries' ? 0 : pull(r - R, w)); hit = 'ring'; const step = TAU / cr.n, i = Math.round(wrapPi(a - cr.base) / step), d = wrapPi(a - cr.base - i * step); cr.hot = ((i % cr.n) + cr.n) % cr.n; if (start && (Math.abs(d) < step * 0.36 || k === 'berries')) { const a2 = cr.base + i * step + (k === 'berries' ? 0 : d * 0.1); if (hold) hold.da = wrapPi(a2 - a) + (hold.da || 0); a = a2; hit = 'mark'; } } }
      if (hit) { c.x = Math.sin(a) * r; c.z = Math.cos(a) * r; const f = K.topAt(c.x, c.z); if (f && f.tier === c.tier) c.y = f.y; } drawRing(cr, hit === 'mark' ? cr.hot : -1); c.snap = hit; return hit;
    },
    ring(k, tier) { drawRing(circle(k, tier, null)); },
    aim(c, r, { ok = true, snap = false, dot = false } = {}) { aim.visible = !!c; pip.visible = !!c && dot; if (!c) return; aim.position.set(c.x + c.n.x * 0.02, c.y + c.n.y * 0.02, c.z + c.n.z * 0.02); aim.quaternion.copy(q.setFromUnitVectors(UP, c.n)); aim.scale.setScalar(r); aim.material.color.set(!ok ? NO : snap ? OK : GOLD); pip.position.copy(aim.position); pip.quaternion.copy(aim.quaternion); pip.material.color.copy(aim.material.color); },
    // linha de corte em volta do bolo: verde quando encaixa no nível certo ou no meio exato
    cut(i, y, { snap = false, ok = true } = {}) {
      const T = V.tiers[i]; band.visible = !!T && y != null; if (!band.visible) return; const t = T.t, key = i + t.shape + t.r; if (key !== bkey) { bkey = key; const p = [], id = [], N = 128; for (let j = 0; j <= N; j++) { const a = j / N * TAU, R = t.r * rho(t.shape, a) + 0.016, x = Math.sin(a) * R, z = Math.cos(a) * R; p.push(x, -0.011, z, x, 0.011, z); if (j < N && j % 4 !== 3) { const k = j * 2; id.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } band.geometry.dispose(); band.geometry = new THREE.BufferGeometry(); band.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); band.geometry.setIndex(id); }
      band.position.y = T.g.position.y + y; band.material.color.set(!ok ? NO : snap ? OK : GOLD);
    },
    // alturas que fazem sentido: rente ao topo (tira o domo) e o meio da massa (duas camadas)
    levels(i) { const t = C.data.tiers[i], L = t?.layers.at(-1); if (!L) return []; const H = layersHeight(t), l = []; if (domeOf(L.item) > 0.012) l.push(H); if (L.h > 0.28) l.push(H - L.h / 2); return l; },
    near(i, y) { let b = null; for (const s of api.levels(i)) if (Math.abs(s - y) < 0.045 && (b == null || Math.abs(s - y) < Math.abs(b - y))) b = s; return b; },
    // com mouse: o confeito aparece translúcido antes do clique
    kiss(c, it) { if (!c || !it) { if (ghost) ghost.visible = false; return; } const s = { nozzle: K.st.nozzle, type: it.type, color: it.color, size: (TIPS[K.st.nozzle] || TIPS.star).size, soft: 0, tier: c.tier, pts: [[c.x, c.y, c.z]], press: [1.1], q: 1 }, key = [s.nozzle, s.color, c.x.toFixed(2), c.y.toFixed(2), c.z.toFixed(2)].join(); ghost ||= mk(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.5, roughness: 0.5, vertexColors: true, side: THREE.DoubleSide })); ghost.visible = true; if (key === gkey) return; gkey = key; ghost.material.color.set(it.color); const S = new Sink(); addStroke(S, s, C.data, 0.4); ghost.geometry.dispose(); ghost.geometry = S.geometry(); },
    // o que não pode, dito antes de encostar
    can(k, c) { const T = V.tiers[c.tier], t = T?.t, L = t?.layers.at(-1), last = c.tier === C.data.tiers.length - 1; switch (k) { case 'cutter': return !!t && last && !t.coat && !t.glaze && !L.fill; case 'syrup': return !!T?.wet && !c.side; case 'scraper': return !!t && !t.glaze && !!(t.coat || L.fill && !c.side); case 'spatula': return !!t && !t.glaze; case 'pour': return !!t && last; case 'dowel': return !!t && last && !c.side && !t.dowels; case 'berries': return !c.side; } return true; },
    clear() { aim.visible = pip.visible = band.visible = dots.visible = false; if (ghost) ghost.visible = false; }, group: g
  };
  return api;
}
