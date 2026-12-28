// Pontos e combos que sobem de onde o dedo está.
import * as THREE from 'three';
import { SERIF } from './art.js';
export function createPopups(ctx) {
  const pool = Array.from({ length: 5 }, () => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.renderOrder = 55; s.visible = false; s.raycast = () => {}; ctx.scene.add(s); return { c, t, s, life: 0 }; }); let px = 0, py = 0, i = 0; const v = new THREE.Vector3(), up = new THREE.Vector3();
  const cv = ctx.renderer.domElement, note = e => { const r = cv.getBoundingClientRect(); px = e.clientX - r.left; py = e.clientY - r.top; }; cv.addEventListener('pointerdown', note); cv.addEventListener('pointermove', note);
  return {
    show(text, { color = '#ffe2a0', big = 1 } = {}) { const p = pool[i++ % pool.length], g = p.c.getContext('2d'); g.clearRect(0, 0, 256, 96); g.font = `italic 56px ${SERIF}`; g.textAlign = 'center'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = 'rgba(50,22,10,.75)'; g.strokeText(text, 128, 64, 244); g.fillStyle = color; g.fillText(text, 128, 64, 244); p.t.needsUpdate = true; const ray = ctx.input.rayAt(px || cv.clientWidth / 2, py || cv.clientHeight / 2), d = 5; p.s.position.copy(ray.origin).addScaledVector(ray.direction, d); const h = 2 * d * Math.tan(THREE.MathUtils.degToRad(ctx.camera.fov / 2)) * 42 / cv.clientHeight * big; p.s.scale.set(h * 256 / 96, h, 1); p.h = h; p.life = 1.1; p.s.visible = true; v.copy(p.s.position); },
    update(dt) { for (const p of pool) { if (p.life <= 0) continue; p.life -= dt; up.set(0, 1, 0).applyQuaternion(ctx.camera.quaternion); p.s.position.addScaledVector(up, dt * p.h * 1.5); p.s.material.opacity = Math.min(1, p.life * 2.5); if (p.life <= 0) p.s.visible = false; } }
  };
}
