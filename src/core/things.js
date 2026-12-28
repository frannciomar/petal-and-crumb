import * as THREE from 'three';
// Registro de objetos com nome, para o tutorial e o livro apontarem sem texto: things.set('ing.flour', obj); things.glow('ing.flour').
export function createThings(ctx) {
  const map = new Map(), on = new Map(), box = new THREE.Box3(), c = new THREE.Vector3(), s = new THREE.Vector3(); let tex = null, t = 0;
  const ring = () => { if (!tex) { const k = document.createElement('canvas'); k.width = k.height = 128; const g = k.getContext('2d'), r = g.createRadialGradient(64, 64, 30, 64, 64, 63); r.addColorStop(0, 'rgba(255,220,140,0)'); r.addColorStop(0.62, 'rgba(255,214,120,.3)'); r.addColorStop(0.8, 'rgba(255,236,180,.95)'); r.addColorStop(0.88, 'rgba(255,210,120,.3)'); r.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); tex = new THREE.CanvasTexture(k); tex.colorSpace = THREE.SRGBColorSpace; } const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(1.5, 1.15, 0.6), transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); m.renderOrder = 50; m.raycast = () => {}; return m; };
  const api = {
    set(id, object) { map.set(id, object); return object; }, get: id => map.get(id), remove(id) { api.glow(id, false); map.delete(id); }, ids: () => [...map.keys()],
    glow(id, yes = true) { if (yes && !on.has(id)) { const m = ring(); ctx.scene.add(m); on.set(id, m); } else if (!yes && on.has(id)) { const m = on.get(id); m.removeFromParent(); m.material.dispose(); on.delete(id); } },
    clear() { for (const id of [...on.keys()]) api.glow(id, false); },
    update(dt) { t += dt; for (const [id, m] of on) { const o = map.get(id); m.visible = !!o?.parent && !ctx.input.active; if (!m.visible) continue; box.setFromObject(o); if (box.isEmpty()) { m.visible = false; continue; } box.getCenter(c); box.getSize(s); m.position.copy(c); m.scale.setScalar(Math.min(2.4, Math.max(0.5, s.length() * 0.95)) * (1.08 + Math.sin(t * 4) * 0.07)); m.material.opacity = 0.8 + Math.sin(t * 4) * 0.2; } }
  };
  return api;
}
