import * as THREE from 'three';
// Dedo e mouse. Cada ponteiro tem a sua sessão: dá para girar o prato com um dedo e confeitar com o outro.
// Quem não acerta objeto nenhum move a câmera (deslizar) ou aproxima (pinça / roda).
const PICK_R = 20, TAP_PX = 10, HOLD_S = 0.45;
export function createInput(ctx, canvas) {
  const { camera, nav, stations } = ctx, items = new Set(), ses = new Map(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tmp = new THREE.Vector3(), nrm = new THREE.Vector3();
  const hidden = new THREE.MeshBasicMaterial({ visible: false }); let W = ctx.stage.size.w, H = ctx.stage.size.h, pinch = null, hover = null;
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const aim = (px, py) => { ndc.set(px / W * 2 - 1, 1 - py / H * 2); ray.setFromCamera(ndc, camera); };
  const ownerOf = o => { for (; o; o = o.parent) if (o.userData.__in) return o.userData.__in; };
  function candidates(px, py, wheel) {
    const act = [...items].filter(i => i.on !== false && (!i.station || i.station === nav.station) && (!i.view || i.view === nav.view || i.view.includes?.(nav.view)) && (!wheel || i.onWheel) && shown(i.object)), objs = act.map(i => i.object), out = [];
    const cast = (x, y, near) => { aim(x, y); for (const h of ray.intersectObjects(objs, true)) { const it = ownerOf(h.object); if (it && !out.some(o => o.it === it)) out.push({ it, h, s: h.distance - (it.priority || 0) * 1.5 + near }); } };
    cast(px, py, 0); if (!out.length) for (let a = 0; a < 8; a++) cast(px + Math.cos(a * 0.785) * PICK_R, py + Math.sin(a * 0.785) * PICK_R, 0.5);
    return out.sort((a, b) => a.s - b.s);
  }
  // Ponto no plano de arraste: número = altura y local da estação; 'camera' = plano de frente para a câmera pelo ponto tocado; THREE.Plane (mundo); função(e) -> qualquer um desses
  function project(s, e) {
    let P = s.it.plane ?? 0; if (typeof P === 'function') P = P(e); if (P == null) P = 0;
    if (typeof P === 'number') s.plane.set(nrm.set(0, 1, 0), -(P + stations[nav.station].position.y));
    else if (P === 'camera') { if (!s.camPlane) s.camPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), s.start); s.plane.copy(s.camPlane); }
    else s.plane.copy(P);
    aim(s.px, s.py); if (ray.ray.intersectPlane(s.plane, tmp)) { e.dp.copy(tmp).sub(e.p); e.p.copy(tmp); } else e.dp.set(0, 0, 0);
    stations[nav.station].worldToLocal(e.lp.copy(e.p)); e.ray = ray.ray;
  }
  const call = (s, fn) => { const f = s.it?.[fn]; if (!f) return; try { return f.call(s.it, s.e); } catch (err) { console.error('[entrada]', fn, err); } };
  const pt = ev => { const r = canvas.getBoundingClientRect(); W = r.width || 1; H = r.height || 1; return [ev.clientX - r.left, ev.clientY - r.top]; };
  // toque em algo que só responde de outra vista ou de outra área: a câmera vai até lá
  function visit(px, py) {
    if (nav.locked || !nav.settled || !ctx.VIEWS[nav.station].column.includes(nav.view)) return false; aim(px, py); const objs = [...items].filter(i => i.on !== false && i.station && shown(i.object)).map(i => i.object); let to = null;
    const h = ray.intersectObjects(objs, true)[0], it = h && ownerOf(h.object); if (it) { const col = ctx.VIEWS[it.station].column, v = [].concat(it.view || nav.view), w = it.view ? v.find(x => col.includes(x)) : it.station === nav.station ? null : 'bench'; if (w) to = [it.station, v.includes('bench') ? 'bench' : w]; }
    if (!to && camera.aspect > 0.8) { focusAt(px, py); const id = foc.x < -ctx.SPAN / 2 - 0.2 ? -1 : foc.x > ctx.SPAN / 2 + 0.2 ? 1 : 0, l = Object.keys(ctx.STATIONS), n = l[l.indexOf(nav.station) + id]; if (id && n && ray.ray.direction.y < -0.05 && Math.abs(foc.z) < 3.6) to = [n, 'bench']; }
    if (!to || (to[0] === nav.station && to[1] === nav.view)) return false; ctx.audio?.play('tap', { vol: 0.5 }); nav.go(...to); return true;
  }
  function begin(s, it, h) {
    s.it = it; s.camPlane = null; s.start = h ? h.point.clone() : new THREE.Vector3(); s.e.hit = h; s.e.item = it; s.e.p.copy(s.start); project(s, s.e); s.e.dp.set(0, 0, 0); return call(s, 'onDown');
  }
  function down(ev) {
    ev.preventDefault?.(); ctx.audio?.unlock(); const [px, py] = pt(ev); try { canvas.setPointerCapture(ev.pointerId); } catch { /* sintético */ }
    const e = { id: ev.pointerId, px, py, dx: 0, dy: 0, total: 0, dist: 0, t: 0, vx: 0, vy: 0, touch: ev.pointerType !== 'mouse', button: ev.button || 0, p: new THREE.Vector3(), lp: new THREE.Vector3(), dp: new THREE.Vector3(), hit: null, twist: 0, pinch: 1 };
    const s = { id: ev.pointerId, px, py, x0: px, y0: py, e, it: null, plane: new THREE.Plane(), held: false, free: false, sent: 0 }; e.session = s; e.input = api;
    // segundo dedo sobre um objeto que pede dois dedos
    const two = [...ses.values()].find(o => o.it?.two && !o.mate); if (two) { two.mate = s; s.mateOf = two; two.a0 = Math.atan2(py - two.py, px - two.px); two.d0 = Math.hypot(py - two.py, px - two.px) || 1; ses.set(s.id, s); return; }
    if (api.enabled) for (const c of candidates(px, py)) if (begin(s, c.it, c.h) !== false) { ses.set(s.id, s); return; }
    s.it = null; s.free = true; ses.set(s.id, s);
    const fr = [...ses.values()].filter(o => o.free); if (fr.length === 2) { nav.drag(0, 0); pinch = { a: fr[0], b: fr[1], d: Math.hypot(fr[0].px - fr[1].px, fr[0].py - fr[1].py) || 1, z: nav.zoom }; focusAt((fr[0].px + fr[1].px) / 2, (fr[0].py + fr[1].py) / 2); }
  }
  const foc = new THREE.Vector3(); function focusAt(px, py) { aim(px, py); const c = stations[nav.station].worldToLocal(foc.copy(ray.ray.origin)), d = nrm.copy(ray.ray.direction).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -stations[nav.station].rotation.y); const k = d.y < -0.05 ? -c.y / d.y : 0; foc.set(c.x + d.x * k, 0, c.z + d.z * k); }
  function move(ev) {
    const [px, py] = pt(ev), s = ses.get(ev.pointerId); if (!s) { if (ev.pointerType === 'mouse') hov(px, py); return; }
    const e = s.e; const now = performance.now(), dt = Math.max(0.004, (now - (s.last || now - 16)) / 1000); s.last = now;
    e.dx = px - s.px; e.dy = py - s.py; const L = Math.hypot(e.dx, e.dy); e.total += L; s.px = e.px = px; s.py = e.py = py; e.dist = Math.hypot(px - s.x0, py - s.y0); const k = Math.min(1, dt * 18); e.vx += (e.dx / dt - e.vx) * k; e.vy += (e.dy / dt - e.vy) * k;
    if (s.mateOf) { const o = s.mateOf, a = Math.atan2(py - o.py, px - o.px), d = Math.hypot(py - o.py, px - o.px) || 1; let w = a - o.a0; w = Math.atan2(Math.sin(w), Math.cos(w)); o.e.twist = -w; o.e.pinch = d / o.d0; o.a0 = a; o.d0 = d; call(o, 'onTwist'); return; }
    if (s.free) {
      if (pinch) { const d = Math.hypot(pinch.a.px - pinch.b.px, pinch.a.py - pinch.b.py); nav.setZoom(pinch.z + Math.log2(d / pinch.d) * 0.8, foc.x, foc.z); return; }
      const X = (px - s.x0) / W, Y = (py - s.y0) / H; if (!s.axis && e.dist > TAP_PX) s.axis = Math.abs(px - s.x0) > Math.abs(py - s.y0) ? 'x' : 'y'; if (s.axis === 'x') nav.drag(X, 0); else if (s.axis === 'y') nav.drag(0, Y); return;
    }
    project(s, e); call(s, 'onMove');
  }
  function up(ev) {
    const s = ses.get(ev.pointerId); if (!s) return; ses.delete(ev.pointerId); if (s.mateOf) { s.mateOf.mate = null; return; } const e = s.e; if (s.last && performance.now() - s.last > 90) e.vx = e.vy = 0; e.cancel = ev.type === 'pointercancel';
    if (s.free) { if (pinch) { pinch = null; for (const o of ses.values()) if (o.free) { o.x0 = o.px; o.y0 = o.py; o.axis = 'none'; } return; } if (e.dist < TAP_PX && e.t < 0.5) { nav.drag(0, 0); if (nav.zoom <= 0 && visit(e.px, e.py)) return; ctx.events.emit('input:empty', { px: e.px, py: e.py }); if (nav.zoom > 0) nav.setZoom(0); nav.drag(0, 0); } else if (s.axis && s.axis !== 'none') nav.release(s.axis === 'x' ? e.vx / W : 0, s.axis === 'y' ? e.vy / H : 0); return; }
    ctx.events.emit('input:up', {}); e.tap = !e.cancel && e.total < TAP_PX * 1.6 && e.t < 0.6 && !s.held; if (e.tap) call(s, 'onTap'); call(s, 'onUp');
  }
  function hov(px, py) { const c = candidates(px, py)[0]?.it || null; if (c !== hover) { hover = c; ctx.events.emit('input:hover', { item: c, px, py }); canvas.style.cursor = c ? c.cursor || 'grab' : 'default'; } }
  function wheel(ev) { ev.preventDefault(); const [px, py] = pt(ev), a = [...ses.values()].find(s => s.it?.onWheel); if (a) { a.e.wheel = Math.sign(ev.deltaY); call(a, 'onWheel'); return; }
    const c = candidates(px, py, true)[0]; if (c) { try { c.it.onWheel({ wheel: Math.sign(ev.deltaY), item: c.it, hit: c.h, px, py }); } catch (e) { console.error(e); } return; } if (!nav.zoom) focusAt(px, py); nav.setZoom(nav.zoom - ev.deltaY * 0.0012, foc.x, foc.z); }
  function key(ev) {
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return; const k = ev.key.toLowerCase(), held = [...ses.values()].find(s => s.it?.onWheel);
    if (k === 'q' || k === 'e') { if (held) { held.e.wheel = k === 'q' ? -1 : 1; call(held, 'onWheel'); } return; }
    if (k === 'arrowleft' || k === 'a') nav.step(-1); else if (k === 'arrowright' || k === 'd') nav.step(1); else if (k === 'arrowup' || k === 'w') nav.step(0, -1); else if (k === 'arrowdown' || k === 's') nav.step(0, 1); else ctx.events.emit('input:key', { key: k });
  }
  ctx.events.on('resize', ({ w, h }) => { W = w || 1; H = h || 1; });
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', wheel, { passive: false }); canvas.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('keydown', key);
  // app em segundo plano ou janela sem foco: solta tudo, para nada ficar preso na mão
  const drop = () => { for (const id of [...ses.keys()]) up({ pointerId: id, type: 'pointercancel' }); };
  addEventListener('blur', drop); document.addEventListener('visibilitychange', () => { if (document.hidden) drop(); });
  const api = {
    enabled: true,
    // name ('chave ou texto' | () => texto) aparece numa etiqueta ao segurar o dedo ou parar o mouse.
    // add(object3D, { name, station, view, priority, plane, cursor, two, onDown, onMove, onUp, onTap, onHold, onTick, onTwist, onWheel }) -> remove()
    // onDown que devolve false recusa o toque e passa para o que está atrás (ou para a câmera).
    add(object, h) { const it = h; it.object = object; object.userData.__in = it; items.add(it); return () => { items.delete(it); if (object.userData.__in === it) delete object.userData.__in; }; },
    // malha invisível que facilita o toque em peças finas
    proxy(geometry, parent) { const m = new THREE.Mesh(geometry, hidden); parent?.add(m); return m; },
    // troca o dono de um toque em andamento (ex.: puxar um pedaço de massa da bola)
    grab(e, h) { const s = e.session; h.object ||= null; s.camPlane = null; s.start = e.p.clone(); s.it = h; e.item = h; return e; },
    release(e) { const s = e.session; s.it = null; s.free = true; s.axis = 'none'; },
    // devolve o deslize à câmera (o gesto era de viajar, não de mexer no objeto)
    travel(e) { const s = e.session; s.it = null; s.free = true; s.axis = null; },
    get active() { return [...ses.values()].filter(s => s.it).length; },
    raycast(px, py, objs) { aim(px, py); return ray.intersectObjects([].concat(objs), true); },
    rayAt(px, py) { aim(px, py); return ray.ray; },          // THREE.Ray compartilhado: use na hora, não guarde
    screen(p) { tmp.copy(p).project(camera); return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H, w: W, h: H, behind: tmp.z > 1 }; },
    update(dt) { for (const s of ses.values()) { s.e.t += dt; if (s.it) { if (!s.held && s.e.t > HOLD_S && s.e.dist < TAP_PX) { s.held = true; ctx.events.emit('input:hold', { item: s.it, px: s.px, py: s.py }); call(s, 'onHold'); } call(s, 'onTick'); } } }
  };
  return api;
}
