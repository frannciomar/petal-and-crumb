import * as THREE from 'three';
import { cakeHeight } from '../core/cake.js';
import { clamp } from './shape.js';
import { STARS, PASS } from '../data/score.js';
// Campainha: o bolo vai para a vitrine, gira e recebe a ficha com a nota. Tocar de novo entrega e abre uma tábua nova.
export function createScore(K) {
  const { ctx, S, top } = K, C = ctx.cake, w = new THREE.Vector3(), dir = new THREE.Vector3(), up = new THREE.Vector3(); let card = null, res = null, show = 0, t = 0, shown = 0, leaving = false; const F = 'Georgia, "Times New Roman", serif';
  function draw(g, W, H) {
    const r = res; g.fillStyle = '#fbf4e4'; g.beginPath(); g.roundRect(6, 6, W - 12, H - 12, 26); g.fill(); g.strokeStyle = '#b8924e'; g.lineWidth = 5; g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.roundRect(17, 17, W - 34, H - 34, 18); g.stroke(); if (!r) return; const k = shown; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#4a2a1a'; g.font = `bold 150px ${F}`; g.fillText(Math.round(r.total * k), 190, 135);
    for (let i = 0; i < 3; i++) { const on = r.total * k >= STARS[i]; g.fillStyle = on ? '#e2a62e' : '#e4d8bd'; g.beginPath(); for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, q = j % 2 ? 15 : 36; g.lineTo(100 + i * 90 + Math.cos(a) * q, 252 + Math.sin(a) * q); } g.fill(); }
    ['structure', 'bake', 'finish', 'decor', 'harmony'].forEach((p, i) => { const y = 52 + i * 51; g.textAlign = 'left'; g.fillStyle = '#5a3825'; g.font = `bold 37px ${F}`; g.fillText(ctx.t('center.part.' + p), 372, y); g.fillStyle = '#ecdfc4'; g.beginPath(); g.roundRect(650, y - 12, 330, 24, 12); g.fill(); const v = r.parts[p] * k; g.fillStyle = v > 0.75 ? '#7ba05b' : v > 0.45 ? '#e0a63c' : '#cf6a4f'; g.beginPath(); g.roundRect(650, y - 12, Math.max(24, 330 * v), 24, 12); g.fill(); });
  }
  const api = {
    get on() { return show > 0; },
    finish() {
      if (!C.data.tiers.length || K.st.where === 'fridge') { K.hint(K.st.where === 'fridge' ? 'infridge' : 'nocake'); return; } if (C.data.done) { api.deliver(); return; } if (K.ops.flowing) K.ops.settle(true); K.hand.drop();
      res = ctx.build.judge(C.data, ctx.job?.recipe); C.data.score = res.total; C.data.done = true; K.touch('finish'); show = 1; t = 0; shown = 0; if (!card) { card = ctx.sign({ w: 1024, h: 320, width: 4.3, draw }); S.add(card.mesh); card.mesh.raycast = () => {}; ctx.input.add(ctx.input.proxy(new THREE.PlaneGeometry(4.3, 1.35), card.mesh), { station: 'center', view: 'show', onTap() { ctx.nav.go('center', 'bench'); } }); }
      card.mesh.visible = true; card.redraw(); ctx.nav.go('center', 'show'); K.omega = 1.1; ctx.events.emit('cake:finish', { cake: C.data, score: res.total, result: res });
    },
    deliver() { if (leaving) return; leaving = true; const h = top.position.y; ctx.audio.play('whoosh'); K.tween(0.8, f => { const e = f * f; top.position.set(0, h + e * 0.4, 0); top.scale.setScalar(Math.max(0.001, 1 - e)); }, () => { top.getWorldPosition(w); w.y += 0.6; ctx.fx.burst('sparkle', w, 26, { spread: 1.4 }); top.position.set(0, h, 0); top.scale.setScalar(1); leaving = false; K.newCake(); K.hint('fresh'); }); },
    update(dt) {
      if (!show) return; const here = ctx.nav.station === 'center' && ctx.nav.view === 'show'; t += dt; if (!here && t > 0.3) { show = 0; card.mesh.visible = false; K.tray.visible = true; return; } K.tray.visible = false; const e = clamp((t - 0.7) * 2), cam = ctx.camera; cam.getWorldDirection(dir); up.setFromMatrixColumn(cam.matrixWorld, 1); S.worldToLocal(w.copy(cam.position)); const D = 5.2, vh = 2 * D * Math.tan(cam.fov * Math.PI / 360) / (cam.zoom || 1), k = Math.min(vh * cam.aspect * 0.94 / 4.3, vh * 0.24 / 1.35); card.mesh.scale.setScalar(k); w.addScaledVector(dir, D).addScaledVector(up, -vh * (0.29 + 0.5 * (1 - e) ** 3)); card.mesh.position.copy(w); card.mesh.quaternion.copy(cam.quaternion); if (Math.abs(K.omega) < 0.35) K.omega = 0.35;
      const s = clamp((t - 1.1) / 1.3); if (s !== shown) { const a = Math.floor(shown * 12); shown = s; if (Math.floor(s * 12) !== a) { card.redraw(); if (s < 1) ctx.audio.play('tick'); else { ctx.audio.play(res.total >= STARS[2] ? 'fanfare' : res.total >= PASS ? 'perfect' : 'good'); top.getWorldPosition(w); w.y += cakeHeight(C.data) + 0.4; if (res.total >= STARS[1]) ctx.fx.burst('confetti', w, res.total >= STARS[2] ? 90 : 40, { spread: 1.5, color: ['#f29bb0', '#f9d56e', '#8fc7b5', '#ffffff', '#c7a4e0'] }); ctx.fx.burst('sparkle', w, 24, { spread: 1.8 }); ctx.say(res.notes[0], { sec: 6 }); } } }
    }
  };
  return api;
}
