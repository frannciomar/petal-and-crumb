import * as THREE from 'three';
// Levar um item na mão, inclusive de uma bancada para outra: encoste o objeto na borda da tela e a câmera vira junto.
const EDGE = 0.1, WAIT = 0.32;
export function createCarry(ctx) {
  const zones = new Set(), { events, stations, nav, input, scene } = ctx, v = new THREE.Vector3(), q = new THREE.Quaternion(); let cur = null;
  const ok = z => (!z.view || z.view === nav.view) && z.station === nav.station && z.accepts(cur.item);
  function find(e) { let best = null, bd = 1e9; for (const z of zones) if (ok(z)) { if (z.hits) { const h = input.raycast(e.px, e.py, z.hits())[0]; if (h) { z._p = nav.toLocal(h.point, z.station); return z; } } const c = typeof z.at === 'function' ? z.at() : z.at; v.set(...c); const y = v.y; stations[z.station].localToWorld(v); const r = input.rayAt(e.px, e.py), k = (v.y - r.origin.y) / r.direction.y, dx = r.origin.x + r.direction.x * k - v.x, dz = r.origin.z + r.direction.z * k - v.z; let d = Math.hypot(dx, dz); if (Math.abs(r.direction.y) < 0.2 || k < 0) d = r.distanceToPoint(v); if (d < z.r && d < bd) { bd = d; best = z; z._p = k > 0 && Math.abs(r.direction.y) >= 0.2 ? nav.toLocal(new THREE.Vector3(v.x + dx, v.y, v.z + dz), z.station) : new THREE.Vector3(c[0], y, c[2]); } } return best; }
  return {
    get item() { return cur?.item || null; }, get object() { return cur?.obj || null; },
    // zone({ station, view?, at: [x,y,z] local | () => [...], r, hits?: () => [malhas], accepts(item) -> bool, onDrop(item, { lp, object, e }) -> false recusa }) -> remove()
    // lp = ponto sob o dedo, no plano da zona (ou na malha tocada, se `hits`), em coordenadas locais da estação.
    zone(z) { zones.add(z); return () => zones.delete(z); },
    // Chame dentro de onDown/onMove/onHold de um handler. object sai do lugar e segue o dedo.
    // onCancel({ object }) roda se soltar fora de uma zona; o dono devolve o objeto. O módulo que recebe cria a própria malha; o objeto carregado é removido da cena.
    take(e, { item, object, lift = 0.9, onCancel }) {
      if (cur) return false; scene.attach(object); cur = { item, obj: object, e, lift, edge: 0, cool: 0.4, tgt: object.position.clone(), onCancel }; events.emit('carry:start', { item }); ctx.audio?.play('pickup');
      input.grab(e, { plane: () => lift, onUp(ev) { const c = cur, z = !ev.cancel && !nav.moving && find(ev); cur = null; const lp = z ? z._p : null;
        if (z && z.onDrop(c.item, { lp, object: c.obj, e: ev }) !== false) { c.obj.removeFromParent(); events.emit('carry:drop', { item: c.item, station: z.station, zone: z }); ctx.audio?.play('putdown'); }
        else { c.onCancel?.({ object: c.obj }); events.emit('carry:cancel', { item: c.item }); } } }); return true;
    },
    update(dt) {
      if (!cur) return; const e = cur.e, s = input.screen(cur.obj.position); cur.cool -= dt;
      const X = e.px / s.w, Y = e.py / s.h, dx = X < EDGE ? -1 : X > 1 - EDGE ? 1 : 0, dy = !dx ? (Y < EDGE * 0.7 ? -1 : Y > 1 - EDGE * 0.7 ? 1 : 0) : 0;
      if ((dx || dy) && !nav.moving && cur.cool <= 0) { cur.edge += dt; if (cur.edge > WAIT) { cur.edge = 0; cur.cool = 1.8; nav.step(dx, dy); } } else { cur.edge = 0; if (!dx && !dy) cur.cool = Math.min(cur.cool, 0.2); }     // parado na borda, só segue para a bancada seguinte depois de uma pausa
      // enquanto a câmera vira, o objeto fica à frente do dedo; parado, segue o plano da bancada
      if (nav.moving || !['bench', 'close', 'top'].includes(nav.view)) { ctx.camera.updateMatrixWorld(); v.set(X * 2 - 1, 1 - Y * 2, 0.5).unproject(ctx.camera).sub(ctx.camera.position).normalize(); cur.tgt.copy(ctx.camera.position).addScaledVector(v, nav.focusDist * 0.72); }
      else { const y = stations[nav.station].position.y + cur.lift, r = input.rayAt(e.px, e.py), k = (y - r.origin.y) / r.direction.y; if (k > 0 && k < 30) cur.tgt.copy(r.origin).addScaledVector(r.direction, k); }
      cur.obj.position.lerp(cur.tgt, 1 - Math.exp(-dt * 16)); q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, stations[nav.station].rotation.y); cur.obj.quaternion.slerp(q, 1 - Math.exp(-dt * 6));
      const z = find(e); if (z !== cur.over) { cur.over = z; events.emit('carry:over', { item: cur.item, zone: z }); }
    }
  };
}
