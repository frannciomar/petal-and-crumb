// Visita guiada: fala curta, luz no objeto certo e um rastro que mostra o gesto. Avança pelo que o jogador faz.
import * as THREE from 'three';
const near = (st, v) => c => c.nav.station === st && (!v || c.nav.view === v);
const STEPS = [
  { say: 'game.t.hello', time: 5 }, { say: 'game.t.left', swipe: [1, 0], ok: near('left') }, { say: 'game.t.oven', swipe: [0, 1], ok: near('left', 'oven') }, { say: 'game.t.right', swipe: [-1, 0], ok: near('right') },
  { say: 'game.t.center', swipe: [1, 0], ok: near('center') }, { say: 'game.t.book', glow: 'book', ok: (c, b) => b.isOpen }, { say: 'game.t.pick', book: true, ok: c => !!c.job }, { say: 'game.t.tip', time: 6, shut: true }
];
export function createTutor(ctx, st, book) {
  // rastro de luz preso à câmera
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,248,225,1)'); r.addColorStop(0.35, 'rgba(255,214,130,.65)'); r.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const N = 9, dots = Array.from({ length: N }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0 })); s.renderOrder = 60; s.raycast = () => {}; s.visible = false; ctx.scene.add(s); return s; }), v = new THREE.Vector3();
  let t = 0, said = false, glow = null, touching = 0; const cv = ctx.renderer.domElement; cv.addEventListener('pointerdown', () => { touching = 1.2; });
  // altura do rastro (-1 base .. 1 topo): passa pela faixa livre de cada vista, nunca por cima do bolo, do livro ou das vasilhas
  const LANE = { left: { bench: -0.42, oven: -0.72, micro: 0.4 }, center: { bench: 0.3, shelf: 0.7, fridge: -0.72 }, right: { bench: 0.42, rack: 0.4, drawer: -0.72 } }, lane = () => LANE[ctx.nav.station]?.[ctx.nav.view] ?? 0.3;
  const cur = () => STEPS[st.tutor], stop = () => { if (glow) ctx.things.glow(glow, false); glow = null; dots.forEach(d => { d.visible = false; }); };
  const next = () => { stop(); st.tutor++; t = 0; said = false; ctx.save.touch(); };
  return {
    get active() { return st.tutor < STEPS.length; }, restart() { stop(); st.tutor = 0; t = 0; said = false; ctx.save.touch(); }, end() { stop(); st.tutor = STEPS.length; ctx.save.touch(); },
    update(dt) {
      const s = cur(); if (!s) return; touching = Math.max(0, touching - dt); if (s.book && !book.isOpen && !ctx.job) { st.tutor--; t = 0; said = false; return; } if (s.shut && book.isOpen) return;
      if (!s.time && !s.book && ctx.job && s.say !== 'game.t.tip') { stop(); st.tutor = STEPS.length - 1; t = 0; said = false; return; }           // já começou uma receita sozinho
      t += dt; if (!said || t > 15) { said = true; if (t > 15) t = 0; ctx.say(s.say, { top: !!s.book, sec: s.time || 9 }); }
      if (s.glow && !glow && ctx.nav.is('center', 'bench')) { ctx.things.glow(s.glow); glow = s.glow; } if (s.ok?.(ctx, book)) { ctx.audio.play('good', { vol: 0.5 }); next(); return; } if (s.time && t > s.time) { next(); return; }
      if (s.swipe) { const on = !touching && t > 1, f = (t % 2.2) / 1.5, cam = ctx.camera, H = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 4, W = H * Math.min(cam.aspect, 0.9); dots.forEach((d, i) => { const q = f - i * 0.035; d.visible = on && q > 0 && f < 1.15; if (!d.visible) return; const e = Math.min(1, q), u = (e * e * (3 - 2 * e) - 0.5) * 1.1; v.set(s.swipe[0] * u * W, H * (s.swipe[1] ? -0.68 + s.swipe[1] * u * 0.36 : lane()), -4).applyQuaternion(cam.quaternion).add(cam.position); d.position.copy(v); d.scale.setScalar(0.3 * (1 - i / N * 0.75)); d.material.opacity = 0.75 * Math.sin(Math.min(1, Math.max(0, f)) * Math.PI) * (1 - i / N); }); }
    }
  };
}
