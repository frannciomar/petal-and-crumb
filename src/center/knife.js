import * as THREE from 'three';
import { rng, noise } from '../render/textures.js';
// Marcas de espátula: passadas curtas que se sobrepõem, cada uma com o fundo liso, a borda levantada e riscos finos do aço.
// Uma textura só, repetível: rg = inclinação, b = altura. Custa uma leitura por face, menos que o ruído calculado no fragmento.
let TEX = null;
export function knifeTexture(size = 512) {
  if (TEX) return TEX; const n = size, H = new Float32Array(n * n), R = rng(41), at = (x, y) => H[((y % n + n) % n) * n + (x % n + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = 0.4 + 0.2 * noise(x / n, y / n, 5, 3);
  for (let s = 0; s < 52; s++) {
    const cx = R() * n, cy = R() * n, L = (0.16 + R() * 0.24) * n, w = (0.05 + R() * 0.075) * n, tilt = (R() - 0.5) * 0.3, bend = (R() - 0.5) * 0.5 / n, lvl = 0.34 + R() * 0.26, co = Math.cos(tilt), si = Math.sin(tilt), slope = (R() - 0.5) * 0.16, sd = Math.floor(R() * 900), B = Math.ceil(w + L * Math.abs(si) + Math.abs(bend) * L * L + 2);
    for (let j = -B; j <= B; j++) for (let i = -Math.ceil(L); i <= L; i++) {
      const u = i * co + j * si, t = -i * si + j * co - bend * u * u, a = Math.abs(u) / L, b = Math.abs(t) / w; if (a >= 1 || b >= 1) continue;
      const k = (((cy + j | 0) % n + n) % n) * n + ((cx + i | 0) % n + n) % n, m = Math.min(1, (1 - b) * 5) * Math.min(1, (1 - a) * 4), ln = noise(u / n * 0.5 + 0.5, t / n * 4 + 0.5, 2, sd, 40);
      H[k] += (lvl + slope * t / w + 0.11 * b ** 4 + 0.1 * a ** 7 + (ln - 0.5) * 0.02 - H[k]) * m * m * (3 - 2 * m);
    }
  }
  for (let s = 0; s < 46; s++) { const cx = R() * n | 0, cy = R() * n | 0, r = (0.0022 + R() * R() * 0.0055) * n, q = Math.ceil(r * 2); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) { const d = Math.hypot(i, j) / r; if (d < 2) H[((cy + j + n) % n) * n + (cx + i + n) % n] -= 0.16 * Math.exp(-d * d); } }
  const D = new Uint8Array(n * n * 4), g = n / 26;
  for (let y = 0, k = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) { let a = (at(x - 1, y) - at(x + 1, y)) * g, b = (at(x, y - 1) - at(x, y + 1)) * g; const l = Math.hypot(a, b, 1); D[k] = (a / l * 0.5 + 0.5) * 255; D[k + 1] = (b / l * 0.5 + 0.5) * 255; D[k + 2] = Math.max(0, Math.min(1, at(x, y))) * 255; D[k + 3] = 255; }
  TEX = new THREE.DataTexture(D, n, n); TEX.wrapS = TEX.wrapT = THREE.RepeatWrapping; TEX.magFilter = THREE.LinearFilter; TEX.minFilter = THREE.LinearMipmapLinearFilter; TEX.generateMipmaps = true; TEX.anisotropy = 4; TEX.needsUpdate = true; return TEX;
}
