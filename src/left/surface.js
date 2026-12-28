import * as THREE from 'three';
import { noise } from '../render/textures.js';
import { clamp, lerp } from './chem.js';
// Superfície viva dentro de uma vasilha: campo de alturas polar (ondas se é líquido, sulcos se é creme, monte se é pó) com cor por vértice que se mistura ao mexer.
const NR = 15, NS = 44, N = NR * NS;
export function createSurface(mat, { R = 1, seg } = {}) {
  void seg; const h = new Float32Array(N), v = new Float32Array(N), c = new Float32Array(N * 3), tmp = new Float32Array(N * 3), px = new Float32Array(N), pz = new Float32Array(N), rr = new Float32Array(N), cnt = N;
  const P = new Float32Array(cnt * 3), C = new Float32Array(cnt * 3), U = new Float32Array(cnt * 2), ix = [];
  for (let j = 0; j < NR; j++) for (let i = 0; i < NS; i++) { const k = j * NS + i, r = j / (NR - 1), a = i / NS * Math.PI * 2; px[k] = Math.cos(a) * r; pz[k] = Math.sin(a) * r; rr[k] = r; U[k * 2] = px[k]; U[k * 2 + 1] = pz[k]; if (j < NR - 1) { const n = j * NS + (i + 1) % NS; ix.push(k, n, k + NS, n, n + NS, k + NS); } }
  const geo = new THREE.BufferGeometry(), aP = new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage), aC = new THREE.BufferAttribute(C, 3).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', aP); geo.setAttribute('color', aC); geo.setAttribute('uv', new THREE.BufferAttribute(U, 2)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(cnt * 3), 3)); geo.setIndex(ix);
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = false; mesh.receiveShadow = true; mesh.raycast = () => {}; mesh.frustumCulled = false; mesh.visible = false; const col = new THREE.Color();
  let rad = R, level = 0, awake = 1, spin = 0, t = 0, shown = 0;
  const s = {
    mesh, get awake() { return awake; }, wake(n = 1) { awake = Math.max(awake, n); }, get level() { return shown; }, get radius() { return rad; },
    // altura e raio do líquido na vasilha (a malha segue suave)
    fit(y, r) { if (Math.abs(y - level) > 1e-4 || Math.abs(r - rad) > 1e-4) { level = y; rad = r; awake = Math.max(awake, 0.6); } if (shown === 0 || !mesh.visible) shown = y; },
    fill(rgb) { for (let k = 0; k < N; k++) { c[k * 3] = rgb[0]; c[k * 3 + 1] = rgb[1]; c[k * 3 + 2] = rgb[2]; } awake = Math.max(awake, 0.3); },
    clear() { h.fill(0); v.fill(0); spin = 0; },
    // cai algo em (x, z) da vasilha: cor, monte (pó) ou onda (líquido)
    drop(x, z, w, rgb, amt, bump = 0, wave = 0) { x /= rad; z /= rad; w /= rad; for (let k = 0; k < N; k++) { const d = Math.hypot(px[k] - x, pz[k] - z) / w; if (d > 2.4) continue; const q = Math.exp(-d * d), a = clamp(q * amt); for (let i = 0; i < 3; i++) c[k * 3 + i] += (rgb[i] - c[k * 3 + i]) * a; h[k] += bump * q; v[k] -= wave * q; } awake = 2; },
    // utensílio passando: posição e velocidade (unid/s), raio da cabeça
    stir(x, z, vx, vz, w, visc, dt, mix, rate) {
      x /= rad; z /= rad; w /= rad; const r = Math.hypot(x, z), om = r > 0.05 ? (x * vz - z * vx) / (r * r * rad + 0.05) : 0; spin += (clamp(om, -9, 9) * 0.55 - spin) * Math.min(1, dt * 2.5); const sp = Math.min(6, Math.hypot(vx, vz));
      for (let k = 0; k < N; k++) { const d = Math.hypot(px[k] - x, pz[k] - z) / w; if (d < 2.2) { const q = Math.exp(-d * d * 1.6), e = Math.exp(-((d - 1.35) ** 2) * 5); if (visc > 0.35) { const g = (-0.11 * q + 0.075 * e) * Math.min(1, sp * 0.6) * (0.4 + visc * 0.7); h[k] += (g - h[k]) * Math.min(1, dt * 14 * (q + e)); } else v[k] += (-q * 1.1 + e * 0.8) * sp * dt * 2.2; } }
      s.blend(mix, rate * dt); awake = 2;
    },
    blend(mix, k) { if (k <= 0) return; k = Math.min(1, k); for (let i = 0; i < N * 3; i += 3) { c[i] += (mix[0] - c[i]) * k; c[i + 1] += (mix[1] - c[i + 1]) * k; c[i + 2] += (mix[2] - c[i + 2]) * k; } },
    boil(amt, visc, dt) { const n = Math.ceil(amt * 5); for (let q = 0; q < n; q++) { const k = Math.random() * N | 0; v[k] += (0.25 + Math.random() * 0.5) * amt * (1.2 - visc); } awake = 2; void dt; },
    set spin(x) { spin = x; awake = 2; }, get spin() { return spin; },
    // visc 0..1; gran = aspecto granulado; peak = picos firmes
    update(dt, visc, gran = 0) {
      if (awake <= 0) return false; awake -= dt; t += dt; shown += (level - shown) * Math.min(1, dt * 9); if (Math.abs(level - shown) > 1e-3) awake = Math.max(awake, 0.2);
      if (Math.abs(spin) > 0.02) { tmp.set(c); const th = new Float32Array(1); void th; for (let j = 1; j < NR; j++) { const r = j / (NR - 1), a = spin * dt * (1.25 - r) * NS / 6.2832; for (let i = 0; i < NS; i++) { let u = i - a; u -= Math.floor(u / NS) * NS; const i0 = Math.floor(u) % NS, i1 = (i0 + 1) % NS, f = u - Math.floor(u), A = (j * NS + i0) * 3, B = (j * NS + i1) * 3, k = (j * NS + i) * 3; c[k] = lerp(tmp[A], tmp[B], f); c[k + 1] = lerp(tmp[A + 1], tmp[B + 1], f); c[k + 2] = lerp(tmp[A + 2], tmp[B + 2], f); } } spin *= Math.exp(-dt * (0.7 + visc * 5)); awake = Math.max(awake, 0.3); }
      const liquid = visc < 0.35 && !gran, sub = liquid ? 2 : 1, d = dt / sub, relax = gran ? 0.02 : Math.pow(1 - visc, 2.2) * 5 + 0.05;
      for (let q = 0; q < sub; q++) {
        for (let j = 1; j < NR; j++) for (let i = 0; i < NS; i++) { const k = j * NS + i, a = h[j * NS + (i + 1) % NS], b = h[j * NS + (i + NS - 1) % NS], e = h[k - NS], f = j < NR - 1 ? h[k + NS] : h[k], w = 0.35, L = (a + b - 2 * h[k]) * w + (e + f - 2 * h[k]); if (liquid) v[k] += (L * 150 - h[k] * 6 - v[k] * (1.2 + visc * 16)) * d; else { v[k] += (L * relax * 3 - v[k] * 14) * d; h[k] += L * relax * d * 0.6 - h[k] * relax * 0.12 * d; } }
        let m = 0, n = 0; for (let i = 0; i < NS; i++) { m += h[NS + i]; n += v[NS + i]; } for (let i = 0; i < NS; i++) { h[i] = m / NS; v[i] = n / NS; }
        for (let k = 0; k < N; k++) { h[k] = clamp(h[k] + v[k] * d, -0.2, 0.32); }
      }
      const vort = liquid ? -Math.min(0.16, spin * spin * 0.004) : 0; let g = 1;
      for (let k = 0; k < N; k++) { const r = rr[k], n = gran ? (noise(px[k] * 0.5 + 0.5, pz[k] * 0.5 + 0.5, 26, 4) - 0.5) * 0.05 * gran : 0; P[k * 3] = px[k] * rad; P[k * 3 + 1] = shown + (h[k] + n) * (r > 0.97 ? 0.4 : 1) + vort * (1 - r * r * 1.8) + (r > 0.96 ? 0.012 : 0); P[k * 3 + 2] = pz[k] * rad; col.setRGB(c[k * 3] / 255, c[k * 3 + 1] / 255, c[k * 3 + 2] / 255, THREE.SRGBColorSpace); g = 1 - clamp(-h[k] * 1.6, 0, 0.18); C[k * 3] = col.r * g; C[k * 3 + 1] = col.g * g; C[k * 3 + 2] = col.b * g; }
      aP.needsUpdate = aC.needsUpdate = true; geo.computeVertexNormals(); return true;
    },
    height(x, z) { const r = clamp(Math.hypot(x, z) / rad), j = Math.round(r * (NR - 1)), a = Math.atan2(z, x), i = ((Math.round(a / 6.2832 * NS) % NS) + NS) % NS; return shown + h[j * NS + i]; },
    dispose() { geo.dispose(); mesh.removeFromParent(); }
  };
  return s;
}
// volume -> nível, para um perfil interno raio(y)
export function levelTable(rad, H, n = 40) { const V = [0]; for (let i = 1; i <= n; i++) { const r = rad((i - 0.5) / n * H); V.push(V[i - 1] + Math.PI * r * r * H / n); } return { max: V[n], at(vol) { let i = 0; while (i < n && V[i + 1] < vol) i++; if (i >= n) return H; return (i + (vol - V[i]) / (V[i + 1] - V[i])) / n * H; } }; }
