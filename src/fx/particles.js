import * as THREE from 'three';
// Partículas em um único desenho. fx.burst(tipo, pos MUNDO, n, opções) e fx.emitter(tipo, () => pos MUNDO | null, taxa/s) -> { rate, stop() }.
// g gravidade, drag, life s, size, grow, a opacidade, add 0..1 (aditivo), hard 0..1 (grão nítido), v velocidade inicial, up impulso, floor: some ao tocar y
const P = {
  steam:   { color: '#fff6ec', g: -0.9, drag: 1.2, life: 2.4, size: 0.35, grow: 0.55, a: 0.13, v: 0.12, up: 0.8 },
  cold:    { color: '#dff1ff', g: 0.35, drag: 1.4, life: 2.6, size: 0.45, grow: 0.5, a: 0.12, v: 0.25, up: 0 },
  smoke:   { color: '#4a4340', g: -1.2, drag: 1, life: 2.8, size: 0.4, grow: 0.7, a: 0.3, v: 0.2, up: 1 },
  flour:   { color: '#fffaf0', g: 0.5, drag: 2.6, life: 1.6, size: 0.16, grow: 0.5, a: 0.22, v: 1.1, up: 0.8 },
  cocoa:   { color: '#5a3018', g: 0.6, drag: 2.6, life: 1.5, size: 0.14, grow: 0.45, a: 0.25, v: 0.9, up: 0.7 },
  dust:    { color: '#ffffff', g: 1.2, drag: 1.4, life: 1.2, size: 0.05, grow: 0, a: 0.8, v: 0.35, up: 0, hard: 0.6 },
  sugar:   { color: '#ffffff', g: 9, drag: 0.3, life: 0.8, size: 0.035, grow: 0, a: 1, v: 0.7, up: 0.8, hard: 1 },
  crumb:   { color: '#d9a45c', g: 14, drag: 0.4, life: 0.9, size: 0.06, grow: 0, a: 1, v: 1.6, up: 1.8, hard: 1 },
  drop:    { color: '#fff1d0', g: 16, drag: 0.1, life: 0.8, size: 0.07, grow: 0, a: 0.95, v: 1.5, up: 2.2, hard: 1 },
  bubble:  { color: '#ffffff', g: -0.2, drag: 3, life: 0.7, size: 0.08, grow: 0.05, a: 0.4, v: 0.1, up: 0.1, hard: 0.8 },
  spark:   { color: '#ffb04a', g: 3, drag: 0.6, life: 0.9, size: 0.05, grow: 0, a: 1, v: 1.8, up: 1.8, add: 1, hard: 0.4 },
  sparkle: { color: '#ffe6a6', g: 0.2, drag: 1.5, life: 1.1, size: 0.13, grow: -0.08, a: 0.9, v: 0.9, up: 0.7, add: 1 },
  confetti:{ color: '#f29bb0', g: 2.2, drag: 1.6, life: 2.6, size: 0.1, grow: 0, a: 1, v: 3, up: 4, hard: 1 }
};
export const PRESETS = P;
export function createParticles(ctx, max = 700) {
  const N = 1500, pos = new Float32Array(N * 3), col = new Float32Array(N * 4), dat = new Float32Array(N * 3), live = []; let cap = max; const c = new THREE.Color(), ems = new Set();
  const geo = new THREE.BufferGeometry(), at = (n, a, s) => { const b = new THREE.BufferAttribute(a, s); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); return b; }, A = at('position', pos, 3), B = at('col', col, 4), C = at('dat', dat, 3);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { px: { value: 800 } },
    vertexShader: 'attribute vec4 col; attribute vec3 dat; uniform float px; varying vec4 vC; varying vec3 vD; void main(){ vC = col; vD = dat; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp(dat.x * projectionMatrix[1][1] * px / -m.z, 1.0, 420.0); }',
    fragmentShader: 'varying vec4 vC; varying vec3 vD; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float s = 1.0 - r; float a = mix(s * s * (3.0 - 2.0 * s), smoothstep(0.0, 0.25, s), vD.z) * vC.a; vec3 c = vC.rgb * mix(1.0, 0.75 + 0.5 * (1.0 - gl_PointCoord.y), vD.z); c *= 1.0 + vD.y * 2.5; gl_FragColor = vec4(c, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vD.y)); }' });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 20; pts.raycast = () => {}; ctx.scene.add(pts); const R = () => Math.random() - 0.5;
  function spawn(k, p, o) { if (live.length >= cap) return; const d = P[k]; if (!d) return; c.set(Array.isArray(o.color) ? o.color[Math.random() * o.color.length | 0] : o.color || d.color); const s = o.spread ?? 0.1, v = (o.v ?? d.v) * 2, dir = o.dir;
    live.push({ d, x: p.x + R() * s, y: p.y + R() * s * 0.4, z: p.z + R() * s, vx: R() * v + (dir?.x || 0), vy: (o.up ?? d.up) * (0.5 + Math.random() * 0.7) + (dir?.y || 0), vz: R() * v + (dir?.z || 0), r: c.r, g: c.g, b: c.b, t: 0, life: (o.life ?? d.life) * (0.65 + Math.random() * 0.6), s: (o.size ?? d.size) * (0.7 + Math.random() * 0.6), a: (o.a ?? d.a), floor: o.floor }); }
  return {
    burst(k, p, n = 12, o = {}) { const m = Math.ceil(n * Math.min(1, cap / 700)); for (let i = 0; i < m; i++) spawn(k, p, o); },
    emitter(k, at, rate = 10, o = {}) { const e = { k, at, rate, o, acc: 0, stop() { ems.delete(e); } }; ems.add(e); return e; },
    setCap(n) { cap = Math.min(N, n); }, get count() { return live.length; },
    update(dt) {
      for (const e of ems) { if (e.rate <= 0) continue; e.acc += dt * e.rate * Math.min(1, cap / 700 + 0.2); if (e.acc >= 1) { const p = typeof e.at === 'function' ? e.at() : e.at; while (e.acc >= 1) { e.acc--; if (p) spawn(e.k, p, e.o); } } }
      let n = 0; for (let i = live.length - 1; i >= 0; i--) { const p = live[i], d = p.d; p.t += dt; if (p.t > p.life || (p.floor != null && p.y < p.floor)) { live[i] = live[live.length - 1]; live.pop(); continue; } const k = Math.exp(-d.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - d.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
      for (const p of live) { const d = p.d, f = p.t / p.life, a = p.a * (d.hard ? Math.min(1, (1 - f) * 4) : Math.min(1, f * 6) * (1 - f)); pos.set([p.x, p.y, p.z], n * 3); col.set([p.r, p.g, p.b, a], n * 4); dat.set([Math.max(0.01, p.s + d.grow * p.t), d.add || 0, d.hard || 0], n * 3); n++; }
      geo.setDrawRange(0, n); pts.visible = n > 0; if (n) { A.needsUpdate = B.needsUpdate = C.needsUpdate = true; } mat.uniforms.px.value = ctx.stage.size.h * ctx.renderer.getPixelRatio() * 0.5;
    }
  };
}
