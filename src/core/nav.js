import * as THREE from 'three';
import { STATIONS, VIEWS, ORDER } from './config.js';
// Viagem da câmera em primeira pessoa: desliza de lado pela bancada comprida, entre as três áreas e olha para cima/baixo em cada uma.
const R = THREE.MathUtils.degToRad, clamp = THREE.MathUtils.clamp;
const mk = () => ({ p: new THREE.Vector3(), yaw: 0, pitch: 0, d: 10 });
export function createNav(ctx) {
  const { camera, stations, events } = ctx, cur = mk(), goal = mk(), nb = mk(), vel = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, d: 0 };
  let st = 'center', view = 'bench', zoom = 0, time = 0, dragX = 0, dragY = 0, lock = 0, moved = false; const pan = new THREE.Vector2(), v = new THREE.Vector3();
  // telas largas: mistura a vista comum com a `wide`, conforme a proporção
  const mixed = { c: [0, 0, 0], pitch: 0, w: 0, h: 0 }, fit = V => { const k = V.wide ? clamp((camera.aspect - 0.95) / 0.35, 0, 1) : 0; if (!k) return V; const f = (a, b) => a + (b - a) * k; for (let i = 0; i < 3; i++) mixed.c[i] = f(V.c[i], V.wide.c[i]); for (const q of ['pitch', 'w', 'h']) mixed[q] = f(V[q], V.wide[q]); return mixed; };
  function solve(o, s, name, z = 0) {
    const V = fit(VIEWS[s][name]), S = STATIONS[s], tv = Math.tan(R(camera.fov / 2)), pitch = R(V.pitch);
    const d = Math.max(V.w / 2 / (tv * camera.aspect), V.h / 2 / tv) * (1 - 0.5 * z);
    v.set(V.c[0] + pan.x * z, V.c[1], V.c[2] + pan.y * z); v.y += Math.sin(pitch) * d; v.z += Math.cos(pitch) * d;
    o.p.copy(v).applyAxisAngle(THREE.Object3D.DEFAULT_UP, S.yaw).add(v.set(...S.pos)); o.yaw = S.yaw; o.pitch = pitch; o.d = d; return o;
  }
  const mixTo = (a, b, k) => { a.p.lerp(b.p, k); a.yaw += (b.yaw - a.yaw) * k; a.pitch += (b.pitch - a.pitch) * k; a.d += (b.d - a.d) * k; };
  const side = d => ORDER[ORDER.indexOf(st) + d], vert = d => { const c = VIEWS[st].column, i = c.indexOf(view); return i < 0 ? null : c[i + d]; };
  const nav = {
    get station() { return st; }, get view() { return view; }, get zoom() { return zoom; }, get moving() { return moved; },
    get settled() { return !moved; }, get focusDist() { return cur.d; },
    is: (s, w) => st === s && (!w || view === w),
    lock(on = true) { lock = Math.max(0, lock + (on ? 1 : -1)); }, get locked() { return lock > 0; },     // impede o deslize do jogador (animações, livro)
    go(s = st, w = 'bench', { jump = false } = {}) {
      if (!VIEWS[s]?.[w]) { console.warn('vista inexistente', s, w); return false; }
      const from = { station: st, view }; dragX = dragY = 0;
      if (s !== st || w !== view) { st = s; view = w; zoom = 0; moved = true; events.emit('nav:leave', { ...from, to: { station: s, view: w } }); events.emit('nav:go', { station: s, view: w, from }); }
      if (jump) { solve(goal, st, view, zoom); mixTo(cur, goal, 1); for (const k in vel) vel[k] = 0; place(); }
      return true;
    },
    step(dx, dy = 0) {        // vizinho na horizontal (dx) ou na coluna (dy > 0 desce). Vista especial (close, book...) volta para bench.
      if (lock) return false; if (dx) return side(dx) ? nav.go(side(dx)) : false;
      if (vert(dy)) return nav.go(st, vert(dy)); return vert(0) ? false : nav.go(st, 'bench');
    },
    setZoom(z, px = 0, pz = 0) { zoom = clamp(z, 0, 1); pan.set(clamp(px, -2.5, 2.5), clamp(pz, -2.5, 2.5)); },
    drag(x, y) { if (!lock) { dragX = x; dragY = y; } },         // -1..1, prévia do deslize livre
    release(vx = 0, vy = 0) {     // solta o deslize: decide se viaja
      if (lock) { dragX = dragY = 0; return; }
      const x = dragX + vx * 0.12, y = dragY + vy * 0.12; dragX = dragY = 0;
      if (Math.abs(x) >= Math.abs(y)) { if (Math.abs(x) > 0.22) nav.step(x > 0 ? -1 : 1); } else if (Math.abs(y) > 0.16) nav.step(0, y > 0 ? -1 : 1);
    },
    toLocal: (p, s = st, out = new THREE.Vector3()) => stations[s].worldToLocal(out.copy(p)),
    toWorld: (p, s = st, out = new THREE.Vector3()) => stations[s].localToWorld(out.copy(p)),
    update(dt) {
      time += dt; solve(goal, st, view, zoom);
      const nx = dragX && side(dragX > 0 ? -1 : 1), ny = dragY && vert(dragY > 0 ? -1 : 1), k = Math.min(0.4, Math.abs(dragX || dragY) * 0.5);
      if (dragX) nx ? mixTo(goal, solve(nb, nx, 'bench'), k) : goal.p.x -= clamp(dragX, -1, 1) * 0.5; else if (dragY) ny ? mixTo(goal, solve(nb, st, ny), k) : goal.pitch -= clamp(dragY, -1, 1) * 0.04;
      // mola criticamente amortecida
      const w = 7.5, n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; let far = 0;
      const sp = (o, key, g) => { let x = o[key]; for (let i = 0; i < n; i++) { vel[key] += ((g - x) * w * w - 2 * w * vel[key]) * h; x += vel[key] * h; } far = Math.max(far, Math.abs(g - x)); o[key] = x; };
      sp(cur.p, 'x', goal.p.x); sp(cur.p, 'y', goal.p.y); sp(cur.p, 'z', goal.p.z); sp(cur, 'yaw', goal.yaw); sp(cur, 'pitch', goal.pitch); sp(cur, 'd', goal.d);
      if (moved && !dragX && !dragY && far < 0.06) { moved = false; events.emit('nav:arrive', { station: st, view }); }
      place();
    }
  };
  function place() {
    const s = 0.5 + 0.5 * Math.min(1, cur.d / 12);     // respiração leve
    camera.position.copy(cur.p); camera.position.y += Math.sin(time * 0.62) * 0.03 * s; camera.position.x += Math.sin(time * 0.43) * 0.03 * s;
    camera.rotation.set(-cur.pitch, cur.yaw, Math.sin(time * 0.37) * 0.0014, 'YXZ'); camera.updateMatrixWorld();
  }
  return nav;
}
