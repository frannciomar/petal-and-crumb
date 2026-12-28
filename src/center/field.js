// Creme sobre o bolo como campo de alturas: linhas 0..NS-1 na lateral (de baixo para cima), NS..NS+NT-1 no topo (da borda ao centro).
// Aqui moram a espátula e o raspador: tiram do alto, levam no metal e soltam nos vales (o volume se conserva).
import { outline, clamp, mix, topY, sideTop, hash, domeOf, TAU } from './shape.js';
export const NA = 96, NS = 16, NT = 12, NR = NS + NT, N = NA * NR, HMAX = 0.2;
const enc = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 4096) s += String.fromCharCode(...u8.subarray(i, i + 4096)); return btoa(s); };
const dec = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
export const pack = enc, unpack = dec;
const hex = c => { const n = parseInt(String(c || '#ffffff').slice(1), 16) || 0; return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
export const toRGB = hex;
export const toHex = (r, g, b) => '#' + [r, g, b].map(x => Math.round(clamp(x) * 255).toString(16).padStart(2, '0')).join('');
export class Field {
  constructor() { this.h = new Float32Array(N); this.rough = new Float32Array(N); this.comb = new Float32Array(N); this.col = new Float32Array(N * 3).fill(1); this.pos = new Float32Array(N * 3); this.area = new Float32Array(N); this.multi = false; this.dirty = true; this.blade = {}; }
  // geometria de base: raio, altura e forma do andar (posições em coordenadas do andar, y = 0 na base)
  shape(shape, r, H, dome = 0) {
    if (this.sh === shape && this.r === r && this.H === H && this.dome === dome) return this; this.sh = shape; this.dome = dome; this.r = r; this.H = H; const o = this.o = outline(shape, NA), P = this.pos, hs = H * sideTop(shape), da = o.len * r * TAU / NA; this.hs = hs;
    for (let j = 0; j < NR; j++) for (let a = 0; a < NA; a++) { const i = j * NA + a, k = i * 3; if (j < NS) { P[k] = o.x[a] * r; P[k + 1] = hs * (j + 0.5) / NS; P[k + 2] = o.z[a] * r; this.area[i] = da * hs / NS; } else { const f = 1 - (j - NS) / (NT - 1); P[k] = o.x[a] * r * f; P[k + 1] = this.yTop(f); P[k + 2] = o.z[a] * r * f; this.area[i] = Math.max(0.15, f) * da * r / NT; } }
    this.dirty = true; return this;
  }
  yTop(f) { return this.H * topY(this.sh, f) + this.dome * (1 - f * f); }
  // espessura do creme em um ponto da base
  topAt(x, z) { const o = this.o, a = Math.atan2(x, z), i = (Math.round(a / TAU * NA) + NA) % NA, f = clamp(Math.hypot(x, z) / (this.r * Math.hypot(o.x[i], o.z[i]))); return { f, y: this.yTop(f) + this.h[(NS + Math.round((1 - f) * (NT - 1))) * NA + i] }; }
  sideAt(a, y) { const i = (Math.round(a / TAU * NA) + NA) % NA, j = clamp(Math.round(y / this.hs * NS - 0.5), 0, NS - 1); return this.h[j * NA + i]; }
  fill(th, color, smooth = 1, seed = 1, from = 0, to = N) { const c = hex(color); for (let i = from; i < to; i++) { const a = i % NA, j = i / NA | 0, w = Math.sin(a / NA * TAU * 5 + seed + j * 0.7) * 0.5 + Math.sin(a / NA * TAU * 11 + j * 1.3 + seed * 2) * 0.3 + (hash(i + seed * 97) - 0.5) * 0.5; this.h[i] = Math.max(0, th * (1 + w * (1 - smooth) * 0.7)); this.rough[i] = (1 - smooth) * 0.8; this.col.set(c, i * 3); } this.dirty = true; return this; }
  // pincelada em um ponto 3D: dep deposita, lev nivela pela média local, rough deixa a marca do aço
  dab(x, y, z, R, { dep = 0, lev = 0, rough = 0.4, color, cap = 0.13, top = null } = {}) {
    const P = this.pos, h = this.h, R2 = R * R; let sw = 0, sh = 0, vol = 0; const lo = top === true ? NS * NA : 0, hi = top === false ? (NS + 1) * NA : N;
    for (let i = lo, k = lo * 3; i < hi; i++, k += 3) { const dx = P[k] - x, dy = P[k + 1] - y, dz = P[k + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < R2) { const w = (1 - d / R2) * this.area[i]; sw += w; sh += w * h[i]; } }
    if (!sw) return 0; const m = sh / sw;
    for (let i = lo, k = lo * 3; i < hi; i++, k += 3) { const dx = P[k] - x, dy = P[k + 1] - y, dz = P[k + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d >= R2) continue; let w = 1 - d / R2; w *= w; const old = h[i]; let n = old + (m - old) * lev * w; const add = dep * w * clamp((cap - n) / cap * 2); n += add; vol += add * this.area[i]; h[i] = clamp(n, 0, HMAX); this.rough[i] = mix(this.rough[i], rough * (0.7 + 0.6 * hash(i * 3.7 + Math.floor(old * 900))), clamp(w * 1.2)); if (lev) this.comb[i] *= 1 - w * 0.5;
      if (color && add > 0) { const q = clamp(add * 1.6 / (old + add + 1e-5)); for (let c = 0; c < 3; c++) this.col[k + c] = mix(this.col[k + c], color[c], q); } else if (lev && this.multi) this.smear(i, w * lev * 0.35); }
    this.dirty = true; return vol;
  }
  smear(i, k) { const a = i % NA, l = i - a + (a + NA - 1) % NA, r = i - a + (a + 1) % NA; for (let c = 0; c < 3; c++) { const o = i * 3 + c; this.col[o] = mix(this.col[o], (this.col[l * 3 + c] + this.col[r * 3 + c]) / 2, k); } }
  // uma lâmina reta encostada em uma coluna de células (lateral ou raio do topo). S = { level, load }
  bladeAt(a, top, S, { comb = 0, press = 0.8 } = {}) {
    a = (a % NA + NA) % NA; const lo = top ? NS : 0, hi = top ? NR : NS, n = hi - lo, h = this.h; let m = 0, aw = 0; for (let j = lo; j < hi; j++) { const i = j * NA + a, w = top ? this.area[i] : 1; m += h[i] * w; aw += w; } m /= aw;
    if (S.level == null || S.top !== top) { S.level = m; S.load = 0; S.top = top; } S.level += (m + S.load / n * 0.5 - S.level) * 0.07; const b = Math.max(0.006, S.level);
    for (let j = lo; j < hi; j++) { const i = j * NA + a, d = h[i] - b; if (d > 0) { const q = d * press; h[i] -= q; S.load += q; } }
    let need = 0; for (let j = lo; j < hi; j++) need += Math.max(0, b - h[j * NA + a]) * press; const g = need > 0 ? Math.min(1, S.load / need) : 0;
    for (let j = lo; j < hi; j++) { const i = j * NA + a, d = b - h[i]; if (d > 0) { h[i] += d * press * g; } this.rough[i] *= 0.35; this.comb[i] = mix(this.comb[i], comb, 0.6); if (this.multi) this.smear(i, 0.4); }
    S.load -= need * g; const over = S.load - n * 0.02; if (over > 0) { S.load -= over * 0.5; if (!top) { const e = NS * NA + a; h[e] = Math.min(HMAX, h[e] + over * 0.2); h[e + NA] = Math.min(HMAX, h[e + NA] + over * 0.08); this.rough[e] = Math.min(1, this.rough[e] + 0.05); } } this.dirty = true; return S.load;
  }
  // creme quente escorre: lateral desce, topo se espalha
  slump(k) { const h = this.h; for (let a = 0; a < NA; a++) for (let j = 1; j < NS; j++) { const i = j * NA + a, q = Math.min(h[i] * 0.2, k * h[i] * h[i] * 30); h[i] -= q; h[i - NA] = Math.min(HMAX, h[i - NA] + q); } this.dirty = true; }
  stats() {
    const h = this.h; let A = 0, C = 0, s = 0, sa = 0, t = 0, ta = 0, rg = 0, cb = 0, e = 0, sC = 0, tC = 0, ew = 0;
    for (let j = 0; j < NR; j++) for (let a = 0; a < NA; a++) { const i = j * NA + a, w = this.area[i], on = h[i] > 0.008; A += w; if (on) { C += w; rg += this.rough[i] * w; cb += this.comb[i] * w; } if (j < NS) { s += h[i] * w; sa += w; if (on) sC += w; } else { t += h[i] * w; ta += w; if (on) tC += w; }
      const u = j && j !== NS ? h[i - NA] : h[i], d = j < NR - 1 && j !== NS - 1 ? h[i + NA] : h[i], l = h[j * NA + (a + NA - 1) % NA], r = h[j * NA + (a + 1) % NA]; if (on) { e += Math.abs(h[i] - (u + d + l + r) / 4) * w; ew += w; } }
    const ms = s / sa, mt = t / ta; let v = 0; for (let i = 0; i < NS * NA; i++) v += (h[i] - ms) ** 2; v = Math.sqrt(v / (NS * NA)); let vt = 0; for (let i = NS * NA; i < N; i++) vt += (h[i] - mt) ** 2; vt = Math.sqrt(vt / (NT * NA)); const R = C ? rg / C : 1, bump = ew ? e / ew : 0.02;
    return { cover: C / A, side: ms, top: mt, sideCover: sC / sa, topCover: tC / ta, rough: R, comb: C ? cb / C : 0, dev: v, devTop: vt, smooth: C ? clamp(1 - bump / 0.012 * 0.5 - (v + vt * 0.6) / 0.04 * 0.4 - R * 0.35) : 0, vol: s + t };
  }
  color() { let r = 0, g = 0, b = 0, w = 0; for (let i = 0; i < N; i++) { const q = this.h[i] * this.area[i]; r += this.col[i * 3] * q; g += this.col[i * 3 + 1] * q; b += this.col[i * 3 + 2] * q; w += q; } return w ? toHex(r / w, g / w, b / w) : '#ffffff'; }
  save() {
    const a = new Uint8Array(N); for (let i = 0; i < N; i++) a[i] = Math.round(clamp(this.h[i] / HMAX) * 255); const b = new Uint8Array(N / 4); let k = 0; for (let j = 0; j < NR; j += 2) for (let q = 0; q < NA; q += 2) { const i = j * NA + q; b[k++] = Math.round(clamp(this.rough[i]) * 15) << 4 | Math.round(clamp(this.comb[i]) * 15); }
    const o = { h: enc(a), r: enc(b) }; if (this.multi) { const c = new Uint8Array(N / 4 * 3); k = 0; for (let j = 0; j < NR; j += 2) for (let q = 0; q < NA; q += 2) for (let m = 0; m < 3; m++) c[k++] = Math.round(clamp(this.col[(j * NA + q) * 3 + m]) * 255); o.c = enc(c); } return o;
  }
  load(o, color) {
    const a = dec(o.h), b = dec(o.r), c = o.c ? dec(o.c) : null, base = hex(color); this.multi = !!c; for (let j = 0; j < NR; j++) for (let q = 0; q < NA; q++) { const i = j * NA + q, s = (j >> 1) * (NA / 2) + (q >> 1); this.h[i] = a[i] / 255 * HMAX; this.rough[i] = (b[s] >> 4) / 15; this.comb[i] = (b[s] & 15) / 15; for (let m = 0; m < 3; m++) this.col[i * 3 + m] = c ? c[s * 3 + m] / 255 : base[m]; } this.dirty = true; return this;
  }
}
// monta o campo de um andar salvo; sem dados detalhados, inventa um coerente com th, smooth e cover
export function fieldOf(t, H) {
  const f = new Field(), c = t.coat, L = t.layers[t.layers.length - 1]; f.shape(t.shape || 'round', t.r, H, L ? domeOf(L.item) : 0);
  if (c?.f) f.load(c.f, c.color); else if (c) { f.fill(c.th || 0.07, c.color, c.smooth ?? 0.8, t.r * 7); if ((c.cover ?? 1) < 0.98) for (let i = 0; i < N; i++) { const a = i % NA, j = i / NA | 0, w = 0.5 + 0.5 * Math.sin(a / NA * TAU * 3 + j * 0.35) * Math.cos(a / NA * TAU * 7 - j * 0.6); if (w > c.cover) f.h[i] = 0; } if (c.texture === 'comb') f.comb.fill(1, 0, NS * NA); if (c.texture === 'rustic') f.rough.fill(0.75); }
  if (!c && L?.fill) { if (L.fill.f) f.load(L.fill.f, L.fill.color); else f.fill(L.fill.th, L.fill.color, L.fill.even ?? 0.9, t.r * 3, NS * NA); f.h.fill(0, 0, NS * NA); }
  return f;
}
