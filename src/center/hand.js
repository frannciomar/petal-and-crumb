import * as THREE from 'three';
import { clamp, TAU, rho } from './shape.js';
import { toRGB } from './field.js';
import { layersHeight } from './view.js';
import { SPRINKLES } from '../data/catalog.js';
// A ferramenta "na mão": flutua diante do jogador, vai ao ponto tocado e chama a operação. Uma por vez.
// Tocar na ferramenta a pega; arrastar a ferramenta usa direto; tocar no vazio devolve ao lugar.
export function createHand(K) {
  const { ctx, V, st, mats, P, S, top } = K, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), N = new THREE.Vector3(), U = new THREE.Vector3(0, 1, 0), Mx = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), w = new THREE.Vector3(), tq = new THREE.Quaternion(), tp = new THREE.Vector3(), nL = new THREE.Vector3(), back = [];
  let kind = null, obj = null, rest = null, s = null, session = null, data = {}, extra = null, blob = null, hovering = 0, busy = 0; const offs = [];
  const nameOf = { pour: 'pour', shake: 'shake', dowel: 'dowel' };
  const basis = (y, z) => { Y.copy(y).normalize(); Z.copy(z).addScaledVector(Y, -z.dot(Y)).normalize(); X.crossVectors(Y, Z); return q.setFromRotationMatrix(Mx.makeBasis(X, Y, Z)); };
  // ponto tocado, em coordenadas do bolo
  const C0 = { tier: -1, x: 0, y: 0, z: 0, n: new THREE.Vector3(), side: false, moved: 0, dt: 0.016, e: null };
  function contact(e, lift = 26, out = C0) {
    if (st.where === 'fridge') return null; const py = e.py - (e.touch ? lift : 0), h = ctx.input.raycast(e.px, py, [...V.proxies.filter(Boolean), K.plateHit()])[0]; if (!h) return null; const L = top.worldToLocal(w.copy(h.point)), i = h.object.userData.tier ?? -1; out.tier = i; out.side = false; out.n.set(0, 1, 0);
    if (i < 0) { if (Math.hypot(L.x, L.z) > 1.6 || L.y < -0.12) return null; const t = K.topAt(L.x, L.z); if (!t || t.tier >= 0) return null; out.x = L.x; out.y = 0; out.z = L.z; return out; }
    const T = V.tiers[i], y0 = T.g.position.y, a = Math.atan2(L.x, L.z); nL.copy(h.face.normal); if (nL.y < 0.55) { const y = clamp(L.y, y0 + 0.01, y0 + layersHeight(T.t) - 0.005), r = K.radiusAt(i, a, y - y0); out.side = true; out.x = Math.sin(a) * r; out.z = Math.cos(a) * r; out.y = y; const e2 = 0.04, r1 = rho(T.t.shape, a + e2), r0 = rho(T.t.shape, a - e2); out.n.set(-(Math.cos(a + e2) * r1 - Math.cos(a - e2) * r0), 0, Math.sin(a + e2) * r1 - Math.sin(a - e2) * r0).normalize(); if (out.n.x * out.x + out.n.z * out.z < 0) out.n.negate(); return out; }
    const f = K.topAt(L.x, L.z); out.x = L.x; out.z = L.z; out.y = f ? f.y : L.y; return out;
  }
  const readyAt = { spatula: [1.0, 0.3, 1.75], scraper: [0.75, 0.1, 1.85], cutter: [0.95, 0.3, 1.75], syrup: [1.05, 0.5, 1.7], bag: [0.95, 0.3, 1.75], pour: [1.1, 0.7, 1.55], shake: [1.1, 0.7, 1.65], dowel: [1.05, 0.4, 1.7] };
  function readyPose() { const r = readyAt[kind]; tp.set(...r); if (ctx.nav.view === 'top') { tp.z += 0.1; tp.y += 0.6; } if (kind === 'pour') { tq.identity(); return; } if (kind === 'cutter' && obj.userData.wire) { tq.setFromAxisAngle(X.set(1, 0, 0), 1.35); tp.set(0, 0.12, 2.05); return; } if (kind === 'shake') { tq.setFromAxisAngle(Z.set(0, 0, 1), 0.25); return; } tq.copy(basis(Y.set(0.42, 0.85, 0.3).clone(), Z.set(-0.1, -0.1, 1).clone())); }
  // postura de trabalho no contato c (mundo = local: a estação central não é girada)
  function workPose(c) {
    top.localToWorld(p.set(c.x, c.y, c.z)); N.copy(c.n).applyQuaternion(K.spin.quaternion); const T = V.tiers[c.tier], base = T ? 0.636 + T.g.position.y : 0.636, dir = Math.sign(K.omega) || 1;
    switch (kind) {
      case 'spatula': if (c.side) { basis(Y.set(0, 1, 0).addScaledVector(N, 0.14).clone(), Z.copy(N).addScaledVector(X.crossVectors(U, N), 0.25 * dir).clone()); tp.copy(p).addScaledVector(Y, -0.38).addScaledVector(N, 0.02); tp.y = Math.max(tp.y, base + 0.01); } else { basis(Y.set(0.25, 0.2, 1).clone(), Z.set(0, 1, 0.1 * dir).clone()); tp.copy(p).addScaledVector(Y, -0.45); tp.y = p.y + 0.012; } tq.copy(q); break;
      case 'scraper': { const comb = st.comb ? -1 : 1, t = X.crossVectors(U, N).multiplyScalar(-dir).clone(); if (c.side) { const x = N.clone().multiplyScalar(0.8).addScaledVector(t, 0.6).normalize(); X.copy(x).multiplyScalar(comb); Y.set(0, 1, 0); Z.crossVectors(X, Y); tq.setFromRotationMatrix(Mx.makeBasis(X, Y, Z)); tp.copy(p); tp.y = base + 0.005; tp.addScaledVector(N, 0.006); if (comb < 0) tp.addScaledVector(x, 0.62); } else { const c0 = top.localToWorld(w.set(0, c.y, 0)), y = p.clone().sub(c0).setY(0); if (y.lengthSq() < 0.01) y.set(0, 0, 1); y.normalize(); const x = U.clone().multiplyScalar(0.8).addScaledVector(t.crossVectors(U, y), 0.6).normalize(); X.copy(x); Y.copy(y); Z.crossVectors(X, Y); tq.setFromRotationMatrix(Mx.makeBasis(X, Y, Z)); tp.copy(c0); tp.y = p.y + 0.008; } break; }
      case 'cutter': { const h = s, yy = h?.i != null ? 0.636 + V.tiers[h.i].g.position.y + h.y : p.y, dep = h?.depth || 0, R = T ? T.t.r : 1; const o = top.getWorldPosition(w); if (h?.wire || ctx.progress.best('cutter')?.id === 'leveler') { tq.identity(); tp.set(o.x, yy - 0.12, o.z + R * 1.05 * (1 - dep)); } else { const n = N.clone(); n.y = 0; if (n.lengthSq() < 0.1) n.set(p.x - o.x, 0, p.z - o.z + 0.2); n.normalize(); basis(n, Z.set(0, 1, 0).clone()); tq.copy(q); tp.set(o.x, yy, o.z).addScaledVector(n, R * (1.02 - dep * 0.98)); } break; }
      case 'syrup': basis(Y.set(0.35, 1, 0.55).clone(), Z.set(0, 0, 1).clone()); tq.copy(q); tp.copy(p); break;
      case 'bag': { const g = s?.s?.press ? 0.02 + s.s.press[0] * 0.03 : 0.05; basis(c.side ? Y.copy(N).multiplyScalar(0.95).addScaledVector(U, 0.55).clone() : Y.set(0.24, 1, 0.42).clone(), Z.set(0, 0, 1).clone()); tq.copy(q); tp.copy(p).addScaledVector(Y, g + (s?.s?.pts.length === 1 ? (s.grow || 0.3) * s.s.size * 0.85 : 0.03)); break; }
      case 'pour': tq.setFromAxisAngle(Z.set(0, 0, 1), s?.ok && c.tier >= 0 ? 1.12 : 0.5); tp.set(p.x + 0.5, p.y + 0.72, p.z + 0.02); break;
      case 'shake': { const sh = Math.sin(ctx.time * 32) * 0.05; if (data.sprinkle === 'berries') { tq.identity(); tp.set(p.x + 0.55, p.y + 0.35, p.z + 0.3); } else { basis(Y.set(-0.42, -1, -0.2).clone(), Z.set(0, 0, 1).clone()); tq.copy(q); tp.copy(p).addScaledVector(c.side ? N : U, c.side ? 0.5 : 0.62); tp.y += 0.38 + sh; } break; }
      case 'dowel': tq.identity(); tp.copy(p); tp.y += 0.1; break;
    }
  }
  function setBlob(size, color) { if (!blob || !obj) return; blob.visible = size > 0.02; if (blob.visible) blob.scale.set(0.1 * (0.6 + size * 0.5), 0.32 * (0.5 + size * 0.7), 0.055 * size + 0.012); if (color) blob.material = color; }
  function make(k) {
    if (k === 'pour') { const g = new THREE.Group(), it = data.item, b = P.bowl(ctx.progress.best('bowl')?.id), c = P.creamIn(it); g.add(b, c); g.scale.setScalar(0.95); S.add(g); const src = K.bowls.find(x => x.userData.item === it.id); if (src) { g.position.copy(src.position); src.visible = false; } return { obj: g, temp: true, pos: g.position.clone(), quat: new THREE.Quaternion() }; }
    if (k === 'dowel') { const g = new THREE.Group(); P.mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8).translate(0, 0.45, 0), mats.get('p.rod', () => ctx.mats.wood({ color: '#d9b98a' })), g); g.position.copy(K.rests.dowels.pos); S.add(g); return { obj: g, temp: true, pos: g.position.clone(), quat: new THREE.Quaternion() }; }
    return k === 'syrup' ? K.rests.brush : k === 'shake' ? K.rests['jar.' + data.sprinkle] : K.rests[k];
  }
  const H = {
    get kind() { return kind; }, get loose() { const l = back.map(b => b.r.id); if (rest) l.push(rest.id); return l; }, get state() { return s; }, get pouring() { return kind === 'pour' ? data.item : null; }, contact,
    take(k, o = {}) {
      if (ctx.nav.station !== 'center') return false; const same = kind === k && k !== 'shake' && k !== 'pour'; if (same && !o.nozzle) { if (k === 'scraper') { st.comb = !st.comb; ctx.audio.play('metal', { vol: 0.5 }); K.hint(st.comb ? 'comb' : 'flat'); ctx.save.touch(); return true; } H.drop(); ctx.nav.go('center', 'bench'); return true; }
      if (kind) H.drop(); if (o.nozzle) { st.nozzle = o.nozzle; ctx.save.touch(); K.rests.bag?.obj.userData.setTip(o.nozzle); } data = o; const r = make(k); if (!r) return false; kind = k; rest = r; obj = r.obj; const i = back.findIndex(b => b.r === r); if (i >= 0) back.splice(i, 1); s = session = null; ctx.audio.play(k === 'scraper' || k === 'cutter' || k === 'spatula' ? 'metal' : 'pickup', { vol: 0.5 });
      if (k === 'spatula' || k === 'scraper') { const it = K.active(); blob = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mats.solid(it?.type || 'buttercream', it?.color || '#fff4de')); blob.position.set(k === 'spatula' ? 0 : 0.02, k === 'spatula' ? 0.5 : 0.8, k === 'spatula' ? -0.03 : 0.03); blob.raycast = () => {}; blob.userData.blob = true; obj.add(blob); setBlob(k === 'spatula' && it ? 1 : 0); if (k === 'spatula' && !it) K.hint('nocream'); }
      if (k === 'bag') { const it = K.bagCream(); if (it) { const [a, b, c] = toRGB(it.color); obj.userData.body.material.color.setRGB(0.62 + a * 0.38, 0.6 + b * 0.38, 0.56 + c * 0.4, THREE.SRGBColorSpace); } else K.hint('bagempty'); }
      hit(); if (o.drag) { ctx.input.grab(o.drag, { station: 'center', plane: 1, onTick(e) { H.work(e); }, onWheel(e) { K.omega += e.wheel * 1.3; }, onUp(e) { H.end(e); H.drop(); } }); } else { if (ctx.nav.view === 'bench') ctx.nav.go('center', 'close'); } K.once(k); return true;
    },
    drop(now = false) { if (!kind) return; if (s) H.end(null); if (blob) { blob.geometry.dispose(); blob.removeFromParent(); blob = null; } offs.splice(0).forEach(f => f()); const r = rest; if (now && !r.temp) { r.obj.position.copy(r.pos); r.obj.quaternion.copy(r.quat); if (r.scale) r.obj.scale.setScalar(r.scale); } else back.push({ r, t: 0 }); if (kind === 'pour') { const src = K.bowls.find(x => x.userData.item === data.item?.id); r.src = src; } kind = null; obj = rest = s = session = null; data = {}; },
    emptied(it) { if (kind === 'pour' && data.item?.id === it.id) setTimeout(() => { H.drop(); ctx.nav.go('center', 'bench'); }, 60); else if (blob) setBlob(0); },
    // um toque no bolo com a ferramenta na mão: aceita se o ponto (acima do dedo) cair no bolo ou na tábua
    begin(e) { if (session || !kind) return false; const c = contact(e) || contact(e, 0); if (!c) return false; if (c.tier < 0 && kind !== 'bag' && kind !== 'shake') return false; session = e.session; return true; },
    work(e) {
      const c = contact(e); session ||= e.session; if (c) { c.dt = K.dt || 0.016; c.e = e; c.moved = Math.hypot(e.px - (H.lx ?? e.px), e.py - (H.ly ?? e.py)) / 400; H.lx = e.px; H.ly = e.py; } hovering = c ? 1 : 0;
      if (!c) { if (s) { s.px = s.pz = s.py = null; s.a = null; s.pa ??= null; if (s.op === 'pour') K.ops.pour.tick({ tier: -9 }, s); } const r = ctx.input.rayAt(e.px, e.py - (e.touch ? 26 : 0)), t = (1.25 - r.origin.y) / r.direction.y; if (t > 0) tp.copy(r.origin).addScaledVector(r.direction, t); return; }
      const op = K.ops[kind]; if (!s && op) { const n = { op: kind, item: data.item, kind: data.sprinkle, color: SPRINKLES[data.sprinkle]?.color }; if (op.start(c, n) === false) { n.off = true; } s = n; }
      if (!s.off) { if (s.px === undefined && kind === 'spatula') s.px = null; op.tick(c, s); }
      // dedo parado com a lâmina encostada: o prato gira sozinho, como quem empurra com a outra mão
      const fast = Math.hypot(e.vx, e.vy) > 70 && e.dx; if (!K.busySpin && !s?.off && !s?.done && s?.i != null && (kind === 'scraper' || kind === 'cutter' || kind === 'spatula' && c.side) && !fast && e.t > 0.18) { const g = kind === 'spatula' ? 1.7 : kind === 'cutter' ? 2 : 2.4, d = Math.sign(K.omega) || 1; if (Math.abs(K.omega) < g) K.omega += (d * g - K.omega) * Math.min(1, K.dt * 2.4); }
      workPose(c); if (kind === 'spatula') setBlob(s && !s.off && s.load != null ? clamp(s.load / 0.09) : 1, K.active() && mats.solid(K.active().type, K.active().color)); if (kind === 'scraper') setBlob(s?.bead ? s.bead * 3 : 0);
    },
    end(e) { if (s && !s.off) { const o = s; s = null; K.ops[o.op]?.end(o); } s = null; session = null; hovering = 0; H.lx = H.ly = null; },
    lip(out) { if (!obj) return out.set(0, 2, 0); obj.updateMatrixWorld(); return obj.localToWorld(out.set(-0.4, 0.4, 0)); },
    update(dt) {
      for (let i = back.length - 1; i >= 0; i--) { const b = back[i], r = b.r, k = 1 - Math.exp(-dt * 11); b.t += dt; r.obj.position.lerp(r.pos, k); r.obj.quaternion.slerp(r.quat, k); if (r.scale) r.obj.scale.setScalar(THREE.MathUtils.lerp(r.obj.scale.x, r.scale, k)); if (b.t > 0.6) { r.obj.position.copy(r.pos); r.obj.quaternion.copy(r.quat); if (r.scale) r.obj.scale.setScalar(r.scale); back.splice(i, 1); if (r.temp) { r.obj.traverse(o => o.geometry?.dispose()); r.obj.removeFromParent(); if (r.src) r.src.visible = true; } } }
      if (!kind) return; if (!session) { readyPose(); tp.y += Math.sin(ctx.time * 1.6) * 0.015; } const k = 1 - Math.exp(-dt * (session ? 26 : 9)); obj.position.lerp(tp, k); obj.quaternion.slerp(tq, k); if (rest.scale) obj.scale.setScalar(THREE.MathUtils.lerp(obj.scale.x, 1, k));
    }
  };
  // tocar na ferramenta que flutua: vira o raspador (liso/pente) ou devolve
  function hit() { const g = new THREE.BoxGeometry(0.7, kind === 'pour' || kind === 'shake' ? 0.6 : 1.5, 0.5), m = ctx.input.proxy(g, S), k = kind; const off = ctx.input.add(m, { station: 'center', view: ['close', 'top'], priority: -2, onDown: () => kind === k && !session, onTap() { H.take(k); if (kind === k && k !== 'scraper') { H.drop(); ctx.nav.go('center', 'bench'); } } }); const o = obj, up = () => { m.position.copy(o.position); m.position.y += kind === 'pour' || kind === 'shake' ? 0.2 : 0.6; }; m.onBeforeRender = up; H.follow = up; offs.push(() => { off(); g.dispose(); m.removeFromParent(); H.follow = null; }); }
  const upd = H.update; H.update = dt => { upd(dt); H.follow?.(); };
  ctx.events.on('nav:go', ({ station, view }) => { if (kind && (station !== 'center' || !['close', 'top'].includes(view))) H.drop(); });
  ctx.events.on('input:empty', () => { if (kind && ctx.nav.station === 'center' && ctx.nav.view !== 'bench') { H.drop(); ctx.nav.go('center', 'bench'); } });
  return H;
}
export { TAU };
