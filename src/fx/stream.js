import * as THREE from 'three';
// Fio de líquido caindo (leite, massa, calda, glaçagem). Coordenadas do MUNDO.
// const s = createStream(ctx, { material, visc }); s.set(de, até, raio); s.off(); s.dispose()
export function createStream(ctx, { material, visc = 0.5, parent = ctx.scene } = {}) {
  const RS = 9, H = 20, n = (H + 1) * (RS + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), idx = []; for (let j = 0; j < H; j++) for (let i = 0; i < RS; i++) { const a = j * (RS + 1) + i, b = a + RS + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.castShadow = true; m.raycast = () => {}; m.visible = false; parent.add(m);
  const A = new THREE.Vector3(), B = new THREE.Vector3(); let r = 0, want = 0, head = 0, tail = 0, t = 0;
  const s = {
    mesh: m, get landed() { return want > 0 && head >= 1; },       // já tocou o destino
    set(from, to, radius = 0.06) { A.copy(from); B.copy(to); if (want <= 0) { head = 0; tail = 0; } want = radius; m.visible = true; }, off() { want = 0; },
    update(dt) {
      if (!m.visible) return; t += dt; const v = 3.2 / Math.sqrt(Math.max(0.3, A.y - B.y)) * (1.3 - visc * 0.7); head = Math.min(1, head + dt * v); if (want <= 0) { tail += dt * v; if (tail >= 1) { m.visible = false; r = 0; return; } } else r += (want - r) * Math.min(1, dt * 10);
      for (let j = 0, k = 0; j <= H; j++) { const f = tail + (head - tail) * j / H, y = A.y + (B.y - A.y) * f, q = Math.sqrt(f), wob = (1 - visc) * 0.05 * f, cx = A.x + (B.x - A.x) * q + Math.sin(f * 14 - t * 13) * wob, cz = A.z + (B.z - A.z) * q + Math.cos(f * 11 - t * 11) * wob, end = f > 0.93 ? (f - 0.93) / 0.07 : 0, w = r * (1 - 0.5 * Math.min(1, f * 1.6) + end * end * 0.9) * (1 + Math.sin(f * 24 - t * 17) * 0.07 * (1 - visc));
        for (let i = 0; i <= RS; i++, k += 3) { const a = i / RS * Math.PI * 2, x = Math.cos(a), z = Math.sin(a); pos[k] = cx + x * w; pos[k + 1] = y; pos[k + 2] = cz + z * w; nor[k] = x; nor[k + 1] = 0.12; nor[k + 2] = z; } }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    },
    dispose() { m.removeFromParent(); g.dispose(); streams.delete(s); }
  };
  const streams = ctx.fx.streams; streams.add(s); return s;
}
