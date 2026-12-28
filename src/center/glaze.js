import * as THREE from 'three';
import { gridIndex } from './mesh.js';
import { pack, unpack, NA, NS, NT } from './field.js';
import { outline, rho, TAU, clamp, mix, wrapPi, topY } from './shape.js';
import { creamInfo } from './creams.js';
// Glaçagem: poça que se abre no topo, transborda e desce em dedos. Fino e quente vira película; grosso ou frio vira gotas curtas.
export const SEC = 64;
// 0 = firme, 1 = escorre como xarope. T em °C
export const fluidity = (type, T) => clamp((T - creamInfo(type).set + 5) / (type === 'mirror' ? 13 : 20), 0, 1.25);
const seedDrips = r => { const d = [], n = Math.round(r * 20); for (let i = 0; i < n; i++) d.push({ a: (i + (Math.random() - 0.5) * 0.62) / n * TAU, len: 0, w: 0.055 + Math.random() * 0.045, s: 0.35 + Math.random() * 0.9, v: 0 }); return d; };
export class Glaze {
  constructor({ type, color, temp, r, H, shape, saved }) {
    this.type = type; this.colors = [color]; this.temp = temp; this.r = r; this.H = H; this.sh = shape || 'round'; this.top = new Float32Array(SEC); this.film = new Float32Array(SEC); this.head = new Float32Array(SEC); this.c = [0, 0]; this.vol = 0; this.foot = 0; this.live = !saved; this.o = outline(this.sh, SEC); this.drips = saved ? (saved.drips || []).map(d => ({ s: 0.8, v: 0, ...d })) : seedDrips(r * this.o.len);
    if (saved) { this.colors = saved.colors?.length ? [...saved.colors] : [color]; if (saved.top) unpack(saved.top).forEach((v, i) => { this.top[i] = v / 255; }); else this.top.fill(1); if (saved.film) unpack(saved.film).forEach((v, i) => { this.film[i] = v / 255 * H; }); else { const full = !this.drips.length || type === 'mirror'; for (let i = 0; i < SEC; i++) this.film[i] = full ? H : 0.05 + 0.02 * Math.sin(i * 0.9); if (full) this.foot = 0.05; } this.foot = saved.foot ?? this.foot; }
  }
  get fluid() { return fluidity(this.type, this.temp); }
  get moving() { if (this.fluid < 0.03) return false; for (let i = 0; i < SEC; i++) if (this.head[i] > 4e-6 || this.fluid > 0.12 && this.top[i] < 1 && this.top[i] > 0.8) return true; return this.drips.some(d => d.v > 0.0015); }
  addColor(c) { if (!this.colors.includes(c) && this.colors.length < 4) { this.colors.push(c); return true; } return false; }
  // q volume/s caindo em (x, z); env = temperatura do bolo
  step(dt, q, x, z, env = 22) {
    const { r, H, top, film, head, drips } = this, f = this.fluid, dA = TAU / SEC, th = mix(0.05, 0.02, clamp(f)); this.temp += (env - this.temp) * (1 - Math.exp(-dt / (env < 10 ? 26 : 70)));
    // poça redonda que cresce a partir do ponto de queda até tocar a borda; só transborda onde já tocou
    if (q > 0) { if (!this.vol) { const k = Math.min(1, 0.62 * r / (Math.hypot(x, z) || 1)); this.c = [x * k, z * k]; this.rad = 0.05; } this.vol += q * dt; const D = this._d ||= new Float32Array(SEC); let open = 0; for (let i = 0; i < SEC; i++) { D[i] = Math.hypot(this.o.x[i] * r - this.c[0], this.o.z[i] * r - this.c[1]); if (top[i] < 1) open++; } open /= SEC;
      if (open > 0) { this.rad = (this.rad || r * 2) + q * dt * (0.5 + 0.8 * f) / (th * TAU * Math.max(0.1, this.rad || r) * Math.max(0.25, open)); for (let i = 0; i < SEC; i++) top[i] = Math.min(1, Math.max(top[i], this.rad * (1 + 0.035 * Math.sin(i / SEC * TAU * 3 + 1) + 0.02 * Math.sin(i / SEC * TAU * 5)) / D[i])); if (open < 0.12) top.fill(1); }
      if (open < 1) { const pr = Math.min(1, Math.hypot(x, z) / r), pa = Math.atan2(x, z), w = this._w ||= new Float32Array(SEC); let S = 0; for (let i = 0; i < SEC; i++) { w[i] = top[i] < 1 ? 0 : Math.max(0.05, 1 + 1.6 * pr * Math.cos(i * dA - pa)); S += w[i]; } if (S) for (let i = 0; i < SEC; i++) head[i] += q * dt * (1 - open) * w[i] / S; } }
    // o líquido se nivela: falhas perto da borda fecham sozinhas enquanto está quente
    if (this.vol && f > 0.12) { const n = this._n ||= new Float32Array(SEC); n.set(top); for (let i = 0; i < SEC; i++) if (n[i] < 1 && n[i] > 0.8) { const g = Math.max(n[(i + 1) % SEC], n[(i + SEC - 1) % SEC], n[i] + 0.02); top[i] = n[i] + (g - n[i]) * Math.min(1, dt * 2.2 * f); if (top[i] > 0.984) top[i] = 1; } }
    if (f < 0.03) { for (const d of drips) d.v = 0; return; }
    // parte vira película contínua (fluido fino), parte alimenta os dedos
    const arc = r * this.o.len * dA, filmy = this.type === 'mirror' ? clamp(f * 1.15) : clamp((f - 0.55) * 1.1) * 0.8;
    for (let i = 0; i < SEC; i++) if (head[i] > 0) { const go = head[i] * Math.min(1, dt * 3 * f), v = go * filmy; film[i] += v / (th * arc); head[i] -= v; if (film[i] > H) { this.foot = Math.min(0.32, this.foot + (film[i] - H) * 0.012); film[i] = H; } else if (film[i] < 0.045) film[i] = Math.min(0.045, film[i] + dt * 0.1); }
    if (filmy > 0.1) { const t = this._t ||= new Float32Array(SEC); t.set(film); for (let i = 0; i < SEC; i++) film[i] = Math.max(film[i], mix(t[i], (t[(i + SEC - 1) % SEC] + t[(i + 1) % SEC]) / 2, 0.25)); }
    for (const d of drips) { const i = Math.round(((d.a / TAU) % 1 + 1) % 1 * SEC) % SEC; let got = 0; for (let k = -3; k <= 3; k++) { const m = (i + k + SEC) % SEC, v = head[m] * Math.min(1, dt * 2.6 * f * d.s); head[m] -= v; got += v; }
      const sec = d.w * 2 * 0.045, tgt = got / dt / sec; d.v += (Math.min(0.95 * f, tgt * 1.1) - d.v) * Math.min(1, dt * (tgt > d.v ? 6 : 2)); d.len += d.v * dt; if (d.len > H) { this.foot = Math.min(0.32, this.foot + d.v * dt * 0.01); d.len = H; } }
  }
  stats() { let t = 0, s = 0, ang = this.r * this.o.len * TAU; for (let i = 0; i < SEC; i++) { t += this.top[i] ** 2; s += this.film[i] / this.H; } t /= SEC; s /= SEC; const L = this.drips.filter(d => d.len > 0.03), m = L.reduce((a, d) => a + d.len, 0) / (L.length || 1); const dripArea = L.reduce((a, d) => a + d.len * d.w * 2, 0) / (ang * this.H), dev = Math.sqrt(L.reduce((a, d) => a + (d.len - m) ** 2, 0) / (L.length || 1)); const side = clamp(s + dripArea * (1 - s)); return { top: t, side, cover: clamp((t * this.r / 2 + side * this.H) / (this.r / 2 + this.H)), drips: L.length, mean: m, dev, film: s }; }
  save() { return { type: this.type, colors: [...this.colors], cover: +this.stats().cover.toFixed(3), temp: +this.temp.toFixed(1), foot: +this.foot.toFixed(3), drips: this.drips.filter(d => d.len > 0.02).map(d => ({ a: +wrapPi(d.a).toFixed(3), len: +d.len.toFixed(3), w: +d.w.toFixed(3) })), top: pack(Uint8Array.from(this.top, v => Math.round(clamp(v) * 255))), film: pack(Uint8Array.from(this.film, v => Math.round(clamp(v / this.H) * 255))) }; }
}
// colunas da malha: densas em cada dedo (contorno nítido), espaçadas no resto
const PROFILE = [-1.5, -1.03, -1, -0.9, -0.68, -0.36, 0, 0.36, 0.68, 0.9, 1, 1.03, 1.5];
export function createGlazeSkin(G, field, material, { detail = 1 } = {}) {
  const angs = [], per = G.r * G.o.len, nb = Math.round(72 * detail) + 24; for (let i = 0; i < nb; i++) angs.push(i / nb * TAU); const prof = detail < 0.8 ? PROFILE.filter((_, i) => ![3, 9].includes(i)) : PROFILE;
  for (const d of G.drips) for (const p of prof) angs.push(((d.a + p * d.w / per) % TAU + TAU) % TAU); angs.sort((a, b) => a - b); angs.push(angs[0] + TAU);
  const KT = 7, KB = 3, KS = detail < 0.8 ? 10 : 14, rows = KT + KB + KS + 1, cols = angs.length, n = cols * rows, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3).fill(1), fx = new Float32Array(n * 4), g = new THREE.BufferGeometry();
  const P = new THREE.BufferAttribute(pos, 3); g.setAttribute('position', P); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aFx', new THREE.BufferAttribute(fx, 4)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(new THREE.BufferAttribute(gridIndex(cols, rows, true), 1)); const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; m.name = 'glaze';
  const O = outline(G.sh, 360), at = (arr, a) => { const u = a / TAU * SEC, i = Math.floor(u), f = u - i; return arr[(i + SEC) % SEC] * (1 - f) + arr[(i + 1) % SEC] * f; };
  const fh = (a, row) => field ? field.h[row * NA + Math.round(a / TAU * NA) % NA] : 0;
  const s = { mesh: m, above: 0, update() {
    // líquido se nivela: o topo é um plano um pouco acima da média do creme
    let lv = 0, mx = 0; if (field) { for (let i = NS * NA; i < field.h.length; i++) { lv += field.h[i]; mx += field.h[i] ** 2; } const c = NT * NA; lv /= c; lv += Math.sqrt(Math.max(0, mx / c - lv * lv)) * 1.3; } const th = (a, f) => { if (!field) return 0; const h = field.h[(NS + Math.round((1 - f) * (NT - 1))) * NA + Math.round(a / TAU * NA) % NA]; return Math.max(lv, h * 0.7 + lv * 0.3); };
    const f = clamp(G.fluid), t0 = 0.034 - 0.014 * (G.type === 'mirror' ? 1 : f), H = G.H, r = G.r;
    for (let i = 0; i < cols; i++) { const a = angs[i] % TAU, oi = Math.round(a / TAU * 360) % 360, dx = Math.sin(a) * rho(G.sh, a), dz = Math.cos(a) * rho(G.sh, a), nx = O.nx[oi], nz = O.nz[oi], tp = clamp(at(G.top, a)), spill = tp > 0.985; let L = spill ? at(G.film, a) : 0, cross = 0, own = 0;
      if (spill) for (const d of G.drips) { if (d.len < 0.02) continue; const q = Math.abs(wrapPi(a - d.a)) * per / d.w; if (q < 1.02) { const c = Math.sqrt(Math.max(0, 1 - q * q)), l = d.len - d.w * (1 - c); if (l > L) { L = l; cross = c; own = 1; } } else if (q < 1.6 && d.len > 0.06) { L = Math.max(L, (1.6 - q) * 0.05 + 0.03); } }
      const hs = r => fh(a, r), bx = G.c[0], bz = G.c[1], edgeH = topY(G.sh, 1) * H; let v = i;
      const put = (x, y, z) => { pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; const ao = s.above && y > H - 0.02 ? 1 - 0.5 * Math.exp(-Math.max(0, Math.hypot(x, z) - s.above) / 0.12) : 1; col[v * 3] = col[v * 3 + 1] = col[v * 3 + 2] = ao; v += cols; };
      for (let k = 0; k < KT; k++) { const u = k / (KT - 1), e = Math.min(1, u) * tp, x = mix(bx, dx * r, e), z = mix(bz, dz * r, e), fr = clamp(Math.hypot(x, z) / Math.max(1e-6, r * rho(G.sh, Math.atan2(x, z)))), ft = spill ? 0 : u > 0.9 ? 1 : 0; put(x, (field ? field.yTop(fr) : H * topY(G.sh, fr)) + th(a, fr) + (ft ? -0.004 : t0 * (spill ? 1 : 0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.12)) ** 0.5)), z); }
      const base = hs(NS - 1), topH = edgeH + th(a, 1);
      if (!spill) { for (let k = 0; k < KB + KS + 1; k++) put(dx * r * 0.8, topH - 0.08, dz * r * 0.8); continue; }
      for (let k = 1; k <= KB; k++) { const w = k / (KB + 0.4) * Math.PI / 2, t = spill ? t0 : -0.01; put(dx * r + nx * (base + t) * Math.sin(w), topH + t * Math.cos(w) - (1 - Math.cos(w)) * 0.012, dz * r + nz * (base + t) * Math.sin(w)); }
      for (let k = 0; k <= KS; k++) { let u = k / KS; u = u * (0.55 + 0.45 * (1 - (1 - u) ** 2)); const y = Math.max(0.004, topH - L * u), tail = L > H - 0.01 ? 0 : Math.max(0, (u * L - (L - 0.075)) / 0.075), bulb = own ? Math.exp(-((((L - u * L) - 0.075) / 0.07) ** 2)) * 0.9 : Math.exp(-((((L - u * L) - 0.05) / 0.05) ** 2)) * 0.35, body = own ? 0.28 + 0.72 * cross ** 0.7 : 1, row = clamp(Math.round(y / H * NS - 0.5), 0, NS - 1); let t = L <= 0 ? -0.01 : t0 * (0.85 + bulb) * (own ? 1.3 : 1) * body * Math.sqrt(Math.max(0, 1 - tail * tail)) - (k === KS && tail ? 0.006 : 0); if (L >= H - 0.01) t += G.foot * Math.max(0, 1 - y / 0.09) ** 2 * (0.75 + 0.25 * Math.sin(a * 9) * Math.sin(a * 4 + 1)); put(dx * r + nx * (hs(row) + t), y, dz * r + nz * (hs(row) + t)); }
    }
    P.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j < rows; j++) { const p = j * cols, q = p + cols - 1; let x = N.getX(p) + N.getX(q), y = N.getY(p) + N.getY(q), z = N.getZ(p) + N.getZ(q); const l = Math.hypot(x, y, z) || 1; N.setXYZ(p, x / l, y / l, z / l); N.setXYZ(q, x / l, y / l, z / l); if (!j) for (let i = 0; i < cols; i++) N.setXYZ(i, 0, 1, 0); }
    N.needsUpdate = true; g.boundingSphere = null; return s;
  }, dispose() { g.dispose(); m.removeFromParent(); } };
  return s.update();
}
