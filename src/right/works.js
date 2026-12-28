// Peças sobre a tábua: mover, juntar, girar no pedestal, abrir pétalas, separar. Cada trabalho d = { parts, x, z, ry, ped } fica no save.
import * as THREE from 'three';
import { merge, stale, build, restAt, matOf, spine } from './geo.js'; import { cut, clamp, sm, decM, rd, outline, centroid, enc, encM, box } from './shapes.js';
import { frame, petalPose, rot, yaw, stamens } from './templates.js'; import { inFlower, angleOf, ORCHID, bowPlace } from './flower.js'; import * as P from './paste.js'; import { BY, onBoard } from './bench.js'; import { classify } from './classify.js';
export const MAXP = 44, PH = 0.335;
const rp = [0, 0], v = new THREE.Vector3(), w3 = new THREE.Vector3(), n3 = new THREE.Vector3(), q1 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0);
export const toM = m => { m.decompose(v, q1, w3); return [v.x, v.y, v.z, q1.x, q1.y, q1.z, q1.w].map(x => rd(x, 1e4)); };
export function createWorks(ctx, B, mat, hooks) {
  const S = ctx.stations.right, G = new THREE.Group(); G.name = 'right-works'; S.add(G); const list = [], data = hooks.slice.works;
  const lv = () => ctx.settings.quality === 'low' ? 1 : 2, base = w => w.d.ped ? BY + PH : BY + 0.008;
  const api = { G, list, ped: hooks.slice.ped };
  const placePed = () => B.ped.position.set(api.ped.x, BY, api.ped.z); placePed();
  api.make = d => { const w = { d, dirty: true, sq: 0, sv: 0, lift: 0, mesh: new THREE.Mesh(new THREE.BufferGeometry(), mat) }; w.mesh.castShadow = w.mesh.receiveShadow = true; w.mesh.userData.work = w; G.add(w.mesh); list.push(w); if (!data.includes(d)) data.push(d); rebuild(w); settle(w); ctx.save.touch(); return w; };
  api.add = (parts, x = 0, z = 0.5, ry = 0) => api.make({ parts: [].concat(parts), x: rd(x), z: rd(z), ry: rd(ry), ped: false });
  api.kill = w => { const i = list.indexOf(w); if (i >= 0) list.splice(i, 1); const j = data.indexOf(w.d); if (j >= 0) data.splice(j, 1); w.mesh.geometry.dispose(); w.rim?.geometry.dispose(); w.mesh.removeFromParent(); w.dead = true; ctx.save.touch(); };
  function rebuild(w) { w.dirty = false; const g = merge(w.d.parts, w.d.parts.length > 14 ? Math.min(1, lv()) : lv()); w.mesh.geometry.dispose(); w.mesh.geometry = g; const b = g.boundingBox; w.y0 = b.min.y; w.h = b.max.y - b.min.y; w.rad = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z); const i = w.d.parts.findIndex(p => p.k === 't'); w.core = null; if (i >= 0) { const c = build(w.d.parts[i], 0), a = new THREE.Box3(), M = matOf(w.d.parts[i].m, m1); for (let k = 0; k < c.pos.length; k += 9) a.expandByPoint(v.fromArray(c.pos, k).applyMatrix4(M)); w.core = { y0: a.min.y, y1: a.max.y, x: (a.min.x + a.max.x) / 2, z: (a.min.z + a.max.z) / 2, r: Math.max(a.max.x - a.min.x, a.max.z - a.min.z) / 2 }; } rim(w); }
  // peça recortada e solta: um filete na borda, no tom escuro da própria pasta. Branco sobre branco também se vê
  const rims = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), tone = new THREE.Color();
  function rim(w) {
    if (w.rim) { w.rim.geometry.dispose(); w.rim.removeFromParent(); w.rim = null; } const p = w.d.parts[0]; if (!p || w.d.parts.length !== 1 || p.k !== 's' || !p.c || p.m || w.d.ped || w.h > 0.05) return;
    const { o } = outline(p), c = centroid(o), k = 1 - 0.03 / Math.max(0.08, w.rad), y = w.mesh.geometry.boundingBox.max.y + 0.004, pos = [], col = [], id = [], n = o.length; tone.set(p.cl).multiplyScalar(0.36);
    for (const [a, b] of o) { pos.push(a, y, -b, c[0] + (a - c[0]) * k, y, -(c[1] + (b - c[1]) * k)); col.push(tone.r, tone.g, tone.b, tone.r, tone.g, tone.b); } for (let i = 0; i < n; i++) { const a = i * 2, b = (i + 1) % n * 2; id.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(id); w.rim = new THREE.Mesh(g, rims); w.rim.raycast = () => {}; w.mesh.add(w.rim);
  }
  api.rebuild = rebuild; api.change = (w, ...parts) => { for (const p of parts.length ? parts : w.d.parts) stale(p); w.dirty = true; ctx.save.touch(); };
  const settle = w => { w.mesh.position.set(w.d.x, base(w) - w.y0 + w.lift, w.d.z); w.mesh.rotation.set(0, w.d.ry, 0); };
  api.poke = (w, k = 0.3) => { w.sv = -k * 14; };
  api.single = w => w.d.parts.length === 1; api.onPed = () => list.find(w => w.d.ped);
  api.pick = (px, py, not) => { const h = ctx.input.raycast(px, py, list.filter(w => w !== not).map(w => w.mesh)).find(h => h.face); if (!h) return null; const r = restAt(h), w = h.object.userData.work; return { w, i: r.i, part: w.d.parts[r.i], q: r.q, hit: h, lp: S.worldToLocal(h.point.clone()) }; };
  // direção no plano da bancada -> coordenadas 2D da peça deitada (u, v)
  api.dir2 = (w, dx, dz) => { const c = Math.cos(w.d.ry), s = Math.sin(w.d.ry); return [dx * c - dz * s, -(dx * s + dz * c)]; };
  api.local2 = (w, x, z) => api.dir2(w, x - w.d.x, z - w.d.z);
  api.world2 = (w, u, y) => { const c = Math.cos(w.d.ry), s = Math.sin(w.d.ry); return [w.d.x + u * c - y * s, w.d.z - u * s - y * c]; };
  api.flatSheet = w => api.single(w) && !w.d.ped && w.d.parts[0].k === 's' && !w.d.parts[0].m && !(w.d.parts[0].b && Math.abs(w.d.parts[0].b[1]) > 0.5);
  // recentra uma lâmina livre no próprio centro
  api.recenter = w => { const p = w.d.parts[0]; if (p.k !== 's' || p.c) return; const { o, h } = outline(p), c = centroid(o), [x, z] = api.world2(w, c[0], c[1]); p.o = [o, ...h].map(l => enc(l.map(a => [a[0] - c[0], a[1] - c[1]]))); for (const k of ['pt', 'd', 'dt']) p[k]?.forEach(a => { a[0] -= c[0]; a[2] -= c[1]; }); w.d.x = rd(x); w.d.z = rd(z); api.change(w); };
  // ---- encaixe ----
  // devolve { m: Matrix4 no sistema do alvo, w?, pe? }
  function pose(T, src, hit, lx, lz) {
    const p = src.d.parts[0], alone = src.d.parts.length === 1, C = T.core, kind = p.k === 's' ? (p.c ? cut(p.c).k : 'free') : 't', leaf = p.c && cut(p.c).leaf, ry = src.d.ry - T.d.ry, nP = T.d.parts.filter(x => x.pe).length, M = m => matOf(m, new THREE.Matrix4());
    const solids = T.d.parts.filter(x => x.k === 't').length, bloom = C && (nP > 0 || solids <= 2);
    // pétala: ímã. A flor escolhe o próximo lugar, sempre na ordem certa e sem atravessar as vizinhas
    if (alone && kind === 'petal' && bloom && !leaf && p.c !== 'wing') { const O = ORCHID.filter(o => o[0] === p.c), used = T.d.parts.filter(x => x.pe && x.c === p.c).length;
      if (O[used] && (p.c !== 'sepal' || nP < 6)) { const [, a, f] = O[used], m = petalPose(a * Math.PI / 180, f, C.r * 0.2, p.c === 'lip' ? C.y1 - 0.01 : C.y0 + (C.y1 - C.y0) * 0.55 + (p.c === 'orchidp' ? 0.02 : 0)); m[0] += C.x; m[2] += C.z; return { m: M(m), pe: 1, w: p.c === 'lip' ? 0.7 : 0, a: a * Math.PI / 180 }; }
      const c = inFlower(p.c) ? p.c : 'rose', first = T.d.parts.find(x => x.ro), a0 = first?.a0 ?? rd(Math.atan2(lz - C.z, lx - C.x)); return { m: M(yaw(C.x, C.y0 + 0.004, C.z, angleOf(c, nP, a0, nP + 1))), ro: [nP, nP + 1, rd(clamp(C.r, 0.05, 0.16))], a0, pe: 1 }; }
    if (alone && kind === 'petal' && leaf && C && nP > 2 && !hit) { const a = Math.atan2(lz - C.z, lx - C.x), m = petalPose(a, 80, C.r * 0.9, C.y0 + 0.004); m[0] += C.x; m[2] += C.z; return { m: M(m), pe: 0 }; }
    // tira larga no nó: vira alça ou ponta de laço
    if (alone && p.c === 'band' && !p.b && bloom && !nP && C.r < 0.2) { const i = T.d.parts.filter(x => x.bo).length; if (i < 8) { const q = bowPlace(i); return { m: M(yaw(C.x, (C.y0 + C.y1) / 2 - 0.035 + q.y, C.z, q.a)), bo: q.bo, k: q.k }; } }
    const wide = p.k === 's' ? src.rad : 0;
    if (alone && kind === 'radial' && C && wide > C.r * 0.85) { const k = T.d.parts.filter(x => x.c && cut(x.c).k === 'radial').length; return { m: M(rot(C.x, C.y0 + 0.012 - k * 0.012, C.z, 0, ry)), pe: 0, under: 1 }; }
    if (!hit) return null; const at = T.mesh.worldToLocal(v.copy(hit.hit.point)).clone(), N = hit.hit.face.normal.clone(); if (N.dot(w3.copy(ctx.input.rayAt(rp[0], rp[1]).direction).transformDirection(m2.copy(T.mesh.matrixWorld).invert())) > 0) N.negate();
    const cx = C ? C.x : 0, cz = C ? C.z : 0, out = new THREE.Vector3(at.x - cx, 0, at.z - cz), head = new THREE.Vector3(-Math.sin(ry), 0, -Math.cos(ry)); if (out.length() < 0.07) out.copy(head); out.normalize();
    if (alone && p.k === 's' && p.b && Math.abs(p.b[1]) > 2.1) { let la = Math.atan2(out.z, out.x); const pr = T.d.parts.filter(x => x.la != null); if (pr.length === 1) { const op = pr[0].la + Math.PI; if (Math.abs(Math.atan2(Math.sin(la - op), Math.cos(la - op))) < 1.1) { la = op; out.set(Math.cos(la), 0, Math.sin(la)); } }     // segundo laço alinha com o primeiro
      const inw = out.clone().negate(), side = new THREE.Vector3().crossVectors(inw, UP).normalize(), a = p.b[0], L = extents(p, a), R = L / Math.abs(p.b[1]), Hh = 2 * R * 1.25, X = new THREE.Vector3(), Z = new THREE.Vector3(); // laço: pontas no nó, corpo para fora
      const t = UP, s = side; X.copy(t).multiplyScalar(Math.cos(a)).addScaledVector(s, -Math.sin(a)); Z.crossVectors(X, inw); const m = new THREE.Matrix4().makeBasis(X, inw, Z), c = mid(p), off = new THREE.Vector3(c[0], Math.sign(p.b[1]) * Hh, -c[1]).applyMatrix4(m); m.setPosition(at.clone().sub(off).addScaledVector(UP, 0.01)); return { m, la }; }
    if (alone && kind === 'petal') { const vd = Math.abs(N.y) > 0.75 && !leaf ? head.clone().addScaledVector(N, 0.1) : out.clone().addScaledVector(UP, 0.12), nn = N.clone().multiplyScalar(0.7).addScaledVector(UP, 0.55); if (p.c === 'wing') { vd.copy(out).multiplyScalar(0.12).add(new THREE.Vector3(0, 0, -1)); nn.set(-out.x * 0.5, 1, 0); if (out.x < 0) { /* espelha: vira a asa */ nn.multiplyScalar(-1); } } const e = N.clone().multiplyScalar(0.006).add(at); return { m: M(frame(e.x, e.y, e.z, vd, nn)) }; }
    q1.setFromUnitVectors(UP, N); const Q = q1.clone().multiply(new THREE.Quaternion().setFromAxisAngle(UP, ry));
    if (alone && p.k === 's') return { m: new THREE.Matrix4().compose(at.addScaledVector(N, p.th * 0.42), Q, one) };
    if (alone && p.k === 't' && p.p.length > 1 && src.grip != null && Math.abs(src.grip) > 0.3 && !p.m) { const e = src.grip > 0 ? 0 : p.p.length - 1, o = src.grip > 0 ? p.p.length - 1 : 0, a = new THREE.Vector3(...p.p[e]), d = new THREE.Vector3(...p.p[o]).sub(a).normalize(); q1.setFromUnitVectors(d, N); const c = a.multiplyScalar(1).addScaledVector(d, p.r[e] * 0.35).applyQuaternion(q1); return { m: new THREE.Matrix4().compose(at.clone().sub(c), q1.clone(), one) }; }
    return { m: new THREE.Matrix4().compose(at.addScaledVector(N, alone ? -src.y0 * 0.8 : -src.y0), Q, one) };
  }
  const extents = (p, a) => { const b = box(outline(p).o); return Math.abs(Math.cos(a)) * b.w / 2 + Math.abs(Math.sin(a)) * b.h / 2; }, mid = p => { const b = box(outline(p).o); return [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]; };
  function commit(T, src, ps) {
    const parts = src.d.parts; for (const p of parts) { m1.copy(ps.m); if (p.m) m1.multiply(matOf(p.m, m2)); p.m = toM(m1); if (ps.pe) p.pe = 1; else if (parts.length === 1) delete p.pe; if (ps.ro) { p.ro = ps.ro; p.a0 = ps.a0; } if (ps.bo) { p.bo = ps.bo; if (ps.k && !p.bk) { p.s = rd(p.s * ps.k); p.bk = 1; } } stale(p); if (ps.la != null) p.la = rd(ps.la); delete p.goal; } if (ps.w != null && parts.length === 1) { parts[0].w = rd(Math.max(ps.w, parts[0].w || 0)); stale(parts[0]); }
    T.d.parts.push(...parts); src.d.parts = []; api.kill(src); T.dirty = true; api.poke(T, 0.12); ctx.audio.play('squish', { vol: 0.7, pitch: 1.3 }); ctx.buzz(12); 
    const p = parts[0], n = T.d.parts.filter(x => x.pe).length, q = ps.ro || ps.bo ? 0.92 : 0.85; if (ps.ro) { if (n === 1) shapeCore(T, p.c); relax(T); } if (ps.bo) knotCore(T);
    if (ps.ro && p.c === 'lily' && n === 6 && !T.d.parts.some(x => x.st)) { const c = T.core, k = 0.9 * p.s / 0.63; T.d.parts.push(...stamens(p.cl, k, c.y0 + 0.03).map(x => ({ ...x, p: x.p.map(a => a.map(k => rd(k))), r: x.r.map(k => rd(k)), y: p.y, st: 1, kn: 0.9, dr: rd(p.dr || 0), q: p.q ?? 0.7, m: encM([c.x, 0, c.z, 0, 0, 0, 1]) }))); ctx.audio.play('good', { vol: 0.4 }); }
    if (ps.pe) ctx.events.emit('petal:done', { q: p.q ?? 0.7 }); ctx.tech('assemble', q, { n: T.d.parts.length }); hooks.joined?.(T); ctx.save.touch();
  }
  // toda vez que entra ou sai uma pétala, a flor inteira se ajeita: com 6 já é uma rosa aberta
  function relax(T) { const L = T.d.parts.filter(x => x.ro), n = L.length; if (!n) return; const C = coreOf(T), a0 = L[0].a0 || 0, r = rd(clamp(C.r, 0.05, 0.16)); L.forEach((p, i) => { p.ro = [i, n, r]; if (i) delete p.a0; else p.a0 = a0; p.m = yaw(C.x, rd(C.y0 + 0.004), C.z, angleOf(inFlower(p.c) ? p.c : 'rose', i, a0, n)).map(x => rd(x, 1e4)); stale(p); }); T.dirty = true; }
  const coreOf = T => { if (T.dirty) rebuild(T); return T.core || { x: 0, y0: 0, y1: 0.1, z: 0, r: 0.08 }; };
  // a bola do miolo toma a forma que a flor pede
  function shapeCore(T, c) { const p = T.d.parts.find(x => x.k === 't'); if (!p || p.p.length > 1 || p.tx || p.d || p.pl) return; const R = Math.min(p.r[0], 0.1), S = { rose: [[0.95, 0.72, 0.2], 1.15], tulip: [[0.45, 0.3, 0.3], 1.2], lily: [[0.45, 0.3, 0.2], 0.8] }[c]; if (S) { const o = T.d.parts.find(x => x.pe); if (o && c !== 'lily') p.cl = o.cl; p.p = [0, 1, 2].map(i => [0, rd(i * S[1] * R), 0]); p.r = S[0].map(k => rd(k * R)); delete p.f; } else { p.r = [rd(R)]; if (c === 'daisyp') { p.f = 0.62; p.tx = 'pollen'; } else if (c === 'heartp') p.tx = 'pollen'; } stale(p); const m = T.dirty; T.dirty = true; const y = T.core?.y0; rebuild(T); if (y != null && p.m && !m) p.m[1] = rd(p.m[1] + y - T.core.y0, 1e4); stale(p); T.dirty = true; }
  function knotCore(T) { const p = T.d.parts.find(x => x.k === 't'); if (!p || p.p.length > 1 || T.d.parts.filter(x => x.bo).length !== 1) return; const r = clamp(p.r[0], 0.045, 0.075), d = r * 0.8; p.cl = T.d.parts.find(x => x.bo).cl; p.p = [[0, 0, -rd(d)], [0, 0, 0], [0, 0, rd(d)]]; p.r = [r * 0.86, r * 1.06, r * 0.86].map(x => rd(x)); p.d = [[0.03, rd(r), 0, 0.018, 0.012], [-0.028, rd(r), 0.01, 0.018, 0.012]]; stale(p); const y = T.core?.y0 ?? 0; T.dirty = true; rebuild(T); void y; T.dirty = true; }
  api.relax = relax;
  // ---- pedestal ----
  api.toPed = w => { const p = w.d.parts[0]; if (api.single(w) && p.k === 't' && !p.m && p.p.length > 1) { const L = P.length(p), n = p.p.length; if (L > Math.max(...p.r) * 1.1) { const fat = p.r.slice(0, n >> 1).reduce((a, b) => a + b, 0) > p.r.slice(-(n >> 1)).reduce((a, b) => a + b, 0), a = new THREE.Vector3(...p.p[fat ? 0 : n - 1]), b = new THREE.Vector3(...p.p[fat ? n - 1 : 0]); q1.setFromUnitVectors(b.sub(a).normalize(), UP); p.m = [0, 0, 0, ...q1.toArray().map(x => rd(x, 1e4))]; api.change(w); rebuild(w); } }
    w.d.ped = true; w.d.x = api.ped.x; w.d.z = api.ped.z; w.lift = 0; settle(w); api.poke(w, 0.1); ctx.save.touch(); };
  const at = (e, h) => { const r = ctx.input.rayAt(e.px, e.py), k = (S.position.y + h - r.origin.y) / r.direction.y; v.copy(r.origin).addScaledVector(r.direction, k); return S.worldToLocal(v); };
  const pedNear = e => { at(e, BY + PH); return Math.hypot(v.x - api.ped.x, v.z - api.ped.z) < (api.onPed()?.core ? 0.85 : 0.65); };
  // ---- dedo ----
  let last = { t: -9 };
  const ptr = e => { rp[0] = e.px; rp[1] = e.py; };
  function start(w, e, gx, gz) { const D = e.D = w.e = { w, mode: 'move', gx: gx - w.d.x, gz: gz - w.d.z, x: w.d.x, z: w.d.z }; const p = w.d.parts[0]; w.grip = null; if (api.single(w) && p.k === 't' && p.p.length > 1) { const [u, vv] = api.local2(w, gx, gz), ax = P.axisOf(p), L = P.length(p); w.grip = (u * ax[0] - vv * ax[1]) / (L || 1); } w.d.ped = false; w.held = true; D.home = { x: w.d.x, z: w.d.z }; ctx.audio.play('pickup', { vol: 0.5 }); }
  api.down = e => { ptr(e); const h = e.hit?.object.userData.work ? api.pick(e.px, e.py) : null; if (!h) return false; e.D = { w: h.w, i: h.i, mode: h.w.d.ped ? 'ped' : 'wait', x0: e.lp.x, z0: e.lp.z, gx: h.lp.x, gz: h.lp.z, tilt: 0, px0: e.px, py0: e.py }; at(e, BY + PH + 0.25); e.D.vx = v.x; e.D.vz = v.z; };
  api.move = e => { ptr(e); const D = e.D; if (!D || D.w.dead) return;
    if (D.mode === 'wait') { if (e.dist < 9) return; start(D.w, e, D.gx, D.gz); D.w.held = true; return; }
    if (D.mode === 'ped') { if (e.dist < 7) return; const p = D.w.d.parts[D.i], sheet = p && p.k === 's' && D.w.d.parts.length > 1; D.mode = sheet && p.m && Math.abs(e.py - D.py0) > Math.abs(e.px - D.px0) * 1.4 ? 'tilt' : 'spin'; return; }
    if (D.mode === 'tilt' || D.mode === 'spin') {
      at(e, BY + PH + 0.25); if (Math.hypot(v.x - D.vx, v.z - D.vz) > Math.max(0.95, D.w.rad + 0.55)) { start(D.w, e, api.ped.x, api.ped.z); e.D.gx = e.D.gz = 0; return; }
      if (D.mode === 'spin') { D.w.d.ry += e.dx * 0.012; D.w.vr = e.vx * 0.012; settle(D.w); if (Math.abs(D.acc = (D.acc || 0) + e.dx) > 26) { D.acc = 0; ctx.audio.play('tick', { vol: 0.25 }); } }
      else { const p = D.w.d.parts[D.i]; if (!p?.m) return; if (p.ro) { p.op = rd(clamp((p.op || 0) + e.dy * 0.45 * (0.35 + 0.65 * P.soft(p)), -45, 70), 10); stale(p); D.w.dirty = true; return; } const front = Math.cos(Math.atan2(decM(p.m)[2], decM(p.m)[0]) - D.w.d.ry - Math.PI / 2) >= 0 ? 1 : -1, k = -e.dy * 0.012 * front * (0.35 + 0.65 * P.soft(p)); D.tilt += k; matOf(p.m, m1).multiply(m2.makeRotationX(k)); p.m = toM(m1); D.w.dirty = true; } return; }
    if (D.mode !== 'move') return; const w = D.w, d = w.d;
    // a peça acompanha o ponto puxado e gira como papel arrastado pela ponta
    let ox = D.gx, oz = D.gz; const L = Math.hypot(ox, oz), k = sm(0.1, 0.45, L), nx = e.lp.x, nz = e.lp.z; if (k > 0 && !D.T) { let vx = nx - D.x, vz = nz - D.z; const l = Math.hypot(vx, vz) || 1; vx *= L / l; vz *= L / l; const da = Math.atan2(vz, vx) - Math.atan2(oz, ox), a = Math.atan2(Math.sin(da), Math.cos(da)) * k * 0.9, c = Math.cos(a), s = Math.sin(a); [ox, oz] = [ox * c - oz * s, ox * s + oz * c]; d.ry -= a; D.gx = ox; D.gz = oz; }
    D.x = nx - ox; D.z = nz - oz; if (onBoard(D.x, D.z, 0.02)) D.home = { x: D.x, z: D.z };
    if (!onBoard(nx, nz, 0.12)) { if (D.form) { D.form = 0; delete d.parts[0].ro; delete d.parts[0].bo; api.change(w, d.parts[0]); } w.held = false; w.snap = false; D.mode = 'gone'; hooks.leave(w, e, D.home); return; }
    d.x = rd(D.x); d.z = rd(D.z); D.T = null; const h = api.pick(e.px, e.py, w); let T = h?.w, flat = T && api.flatSheet(T) && !T.d.parts[0].c && T.rad > 0.55;
    if (T && flat && api.flatSheet(w)) T = null;                                              // sobre a massa aberta: só passa por cima
    if (!T) { const pw = api.onPed(); if (pw && pw !== w && pedNear(e)) T = pw; }
    if (T && T.d.parts.length + d.parts.length <= MAXP) { const pt = T.mesh.worldToLocal(ctx.nav.toWorld(at(e, base(T) + 0.1), 'right', new THREE.Vector3())), ps = pose(T, w, h?.w === T ? h : null, pt.x, pt.z); if (ps) { D.T = T; D.ps = ps; const M = m1.multiplyMatrices(m2.compose(T.mesh.position, T.mesh.quaternion, one), ps.m); M.decompose(w.tp ||= new THREE.Vector3(), w.tq ||= new THREE.Quaternion(), w3); const q = d.parts[0]; if ((ps.ro || ps.bo) && String(q.ro) + q.bo !== String(ps.ro) + ps.bo) { if (ps.ro) q.ro = ps.ro; else q.bo = ps.bo; D.form = 1; api.change(w, q); } if (ps.w != null && Math.abs((d.parts[0].w || 0) - ps.w) > 0.06) { D.w0 ??= d.parts[0].w || 0; d.parts[0].w = rd(ps.w); api.change(w, d.parts[0]); } } }
    if (D.form && !(D.T && (D.ps.ro || D.ps.bo))) { D.form = 0; delete d.parts[0].ro; delete d.parts[0].bo; api.change(w, d.parts[0]); }
    if (!D.T && D.w0 != null) { d.parts[0].w = D.w0; D.w0 = null; api.change(w, d.parts[0]); }
    D.ped = !D.T && !api.onPed() && pedNear(e); w.snap = !!D.T; };
  api.up = e => { const D = e.D; e.D = null; if (!D || D.w.dead) return; const w = D.w; w.held = w.snap = false; if (D.mode !== 'move') { ctx.save.touch(); return; }
    if (D.T && !D.T.dead) { commit(D.T, w, D.ps); return; } if (D.ped) { api.toPed(w); return; } w.d.x = clamp(w.d.x, -1.75, 1.75); w.d.z = clamp(w.d.z, -0.95, 1.95); settleSoon(w); ctx.audio.play('putdown', { vol: 0.35 }); ctx.save.touch(); };
  const settleSoon = w => { w.drop = 1; };
  api.tap = e => { const w = e.D?.w; if (!w || w.dead) return; const now = ctx.time, dbl = last.w === w && now - last.t < 0.4; last = { w, t: now }; const p = w.d.parts[0];
    if (api.single(w) && P.isRaw(p) && !p.m) { kneadStep(w, 0.15); return; }
    if (dbl && !w.d.ped && w.d.parts.length <= 1) { if ((p.dr || 0) > 0.6) { ctx.say('right.dry'); ctx.audio.play('crack'); return; } delete p.m; P.crumple(p); w.d.ry = 0; api.change(w); api.poke(w, 0.5); ctx.audio.play('squish'); ctx.buzz(20); } else if (!w.d.ped) hooks.inspect?.(w); };
  function kneadStep(w, amt) { const p = w.d.parts[0], done = P.knead(p, amt); w.d.ry += 1.1; api.change(w); api.poke(w, 0.55); ctx.audio.play('squish', { vol: 0.6, pitch: 0.8 + p.kn * 0.4 }); ctx.buzz(8); if (done) { ctx.tech('knead', 0.75 + 0.25 * (1 - (p.dr || 0)), { type: p.y }); ctx.audio.play('good', { vol: 0.5 }); ctx.say('right.kneaded'); p.q = 0.9; } }
  api.hold = e => { const D = e.D; if (!D || D.w.dead) return; const w = D.w, p = w.d.parts[0]; if (D.mode === 'wait' && api.single(w) && P.isRaw(p)) { D.mode = 'knead'; D.t = 0; kneadStep(w, 0.12); return; }
    if (w.d.parts.length > 1 && (D.mode === 'ped' || D.mode === 'wait') && D.i >= 0) { const q = w.d.parts[D.i], h = api.pick(e.px, e.py); w.d.parts.splice(D.i, 1); w.dirty = true; m1.compose(w.mesh.position, w.mesh.quaternion, one).multiply(matOf(q.m, m2)).decompose(v, q1, w3); const y = new THREE.Euler().setFromQuaternion(q1, 'YXZ').y; const L0 = q.a0; for (const k of ['m', 'pe', 'ro', 'a0', 'op', 'bo', 'la']) delete q[k]; if (L0 != null) { const f = w.d.parts.find(x => x.ro); if (f) f.a0 = L0; } relax(w); stale(q); const c = h?.lp || v.clone(), n = api.add(q, c.x, c.z, y); e.D = { w: n }; start(n, e, c.x, c.z); ctx.buzz(18); ctx.audio.play('plop'); } };
  api.tick = (e, dt) => { const D = e.D; if (D?.mode === 'knead' && !D.w.dead && (D.t += dt) > 0.32) { D.t = 0; if (D.w.d.parts[0].kn < 1 || D.w.d.parts[0].mb) kneadStep(D.w, 0.12); } };
  api.twist = e => { const D = e.D; if (!D || D.w.dead) return; D.w.d.ry += e.twist; if (D.mode === 'move') { const c = Math.cos(-e.twist), s = Math.sin(-e.twist); [D.gx, D.gz] = [D.gx * c - D.gz * s, D.gx * s + D.gz * c]; } };
  api.wheel = e => { const w = e.D?.w || e.hit?.object.userData.work; if (w && !w.dead) { w.d.ry += e.wheel * 0.2; settle(w); ctx.save.touch(); } };
  let dryT = 0;
  api.update = dt => { const k = 1 - Math.exp(-dt * 18);
    for (const w of [...list]) { if (w.dirty) rebuild(w); const m = w.mesh; w.sv += (-w.sq * 260 - w.sv * 17) * dt; w.sq += w.sv * dt; const s = clamp(1 + w.sq, 0.5, 1.4); m.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
      if (w.vr && w.d.ped && !w.held) { w.d.ry += w.vr * dt; w.vr *= Math.exp(-dt * 3); if (Math.abs(w.vr) < 0.02) w.vr = 0; }
      if (w.snap) { m.position.lerp(w.tp, k); m.quaternion.slerp(w.tq, k); } else { w.lift += ((w.held ? 0.16 : 0) - w.lift) * k; q1.setFromAxisAngle(UP, w.d.ry); m.quaternion.slerp(q1, w.held ? k : 1); v.set(w.d.x, base(w) - w.y0 * s + w.lift, w.d.z); if (w.held || w.drop) m.position.lerp(v, k * 1.4 > 1 ? 1 : k * 1.4); else m.position.copy(v); if (w.drop && m.position.distanceTo(v) < 0.004) w.drop = 0; } }
    glowRing();
    // seca devagar ao ar enquanto está na tábua
    if ((dryT += dt) > 5) { for (const w of list) for (const p of w.d.parts) if ((p.dr || 0) < 1) { p.dr = rd(Math.min(1, (p.dr || 0) + dryT / (P.spec(p.y).dryMin * 60 * 2.5)), 1e4); } dryT = 0; } };
  // aro: acende no pedestal enquanto se leva uma peça e fica verde quando ela vai grudar
  // silhueta do encaixe: a flor mostra, já no ângulo certo, o lugar que a próxima pétala vai ocupar
  const gh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#35d96f', transparent: true, opacity: 0.6, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); gh.visible = false; gh.raycast = () => {}; gh.renderOrder = 58; G.add(gh); let ghK = '';
  const slot = w => { const T = api.onPed(); gh.visible = false; if (!w || w.snap || !T || T === w || !T.core || T.d.parts.length + w.d.parts.length > MAXP || w.d.parts.length > 1) return; const c = Math.cos(T.d.ry), s = Math.sin(T.d.ry), dx = w.d.x - T.d.x, dz = w.d.z - T.d.z, ps = pose(T, w, null, dx * c - dz * s, dx * s + dz * c); if (!ps) return;
    const p = w.d.parts[0], k = [p.c, p.s, p.w, ps.w, T.d.parts.length, ps.ro, ps.a0?.toFixed(1), ps.bo, [...ps.m.elements].map(x => x.toFixed(1))].join(); if (k !== ghK) { ghK = k; const q = { ...p, m: toM(ps.m.clone()) }; if (ps.ro) { q.ro = ps.ro; q.a0 = ps.a0; } if (ps.bo) { q.bo = ps.bo; if (ps.k && !p.bk) q.s = p.s * ps.k; } if (ps.w != null) q.w = ps.w; gh.geometry.dispose(); gh.geometry = merge([q], 0, false); } gh.position.copy(T.mesh.position); gh.quaternion.copy(T.mesh.quaternion); gh.material.opacity = 0.55 + 0.2 * Math.sin(ctx.time * 5); gh.visible = true; };
  const glowRing = () => { const w = list.find(x => x.held && !x.dead), r = B.ring; r.visible = !!w; slot(w); if (!w) return; const pw = api.onPed(), k = 1 + Math.sin(ctx.time * 6) * 0.05; r.position.set(api.ped.x, BY + 0.018, api.ped.z); r.scale.setScalar(k * (pw ? Math.max(1, pw.rad * 1.5) : 1)); r.material.color.set(w.snap || w.e?.ped ? '#8fe08a' : '#ffd98a'); r.material.opacity = w.snap || w.e?.ped ? 0.95 : 0.6; };
  api.movePed = (x, z) => { api.ped.x = rd(clamp(x, -1.45, 1.45)); api.ped.z = rd(clamp(z, -0.7, 1.6)); placePed(); const w = api.onPed(); if (w) { w.d.x = api.ped.x; w.d.z = api.ped.z; } ctx.save.touch(); };
  // desfazer: retrato da tábua (sem o tempo de secagem) antes de cada gesto
  const shotOf = () => JSON.stringify(data), bare = t => t.replace(/"dr":[\d.]+,?/g, ''), past = []; let before = null, stock0 = null; const pastes = () => ctx.store.list('paste', 'right').map(i => structuredClone(i));
  api.mark = () => { before = shotOf(); stock0 = pastes(); }; api.settle = () => { if (before == null) return; const now = shotOf(); if (bare(now) !== bare(before)) { past.push({ d: before, p: stock0 }); if (past.length > 16) past.shift(); hooks.undo?.(past.length); } before = null; };
  api.forget = () => { past.length = 0; before = null; hooks.undo?.(0); }; Object.defineProperty(api, 'canUndo', { get: () => past.length });
  api.undo = () => { const o = past.pop(); hooks.undo?.(past.length); if (!o) return false; before = null; for (const w of [...list]) api.kill(w); for (const d of JSON.parse(o.d)) api.make(d); for (const i of o.p) { const n = ctx.store.get(i.id); if (n) { if (n.g !== i.g) ctx.store.change(n, { g: i.g }); } else ctx.store.add(i); } for (const w of list) { w.sq = 0; api.poke(w, 0.1); } return true; };
  api.load = () => { for (const d of [...data]) if (d.parts?.length) api.make(d); }; api.name = w => classify(w.d.parts); api.pedNear = pedNear; return api;
}
