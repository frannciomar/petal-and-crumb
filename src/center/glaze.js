import * as THREE from 'three';
import { gridIndex, gridNormals } from './mesh.js';
import { pack, unpack, NA, NS, NT } from './field.js';
import { outline, rho, TAU, clamp, mix, wrapPi, topY, hash } from './shape.js';
import { creamInfo } from './creams.js';
// Glaçagem: poça que se abre no topo, transborda e desce em dedos. Fino e quente vira película; grosso ou frio vira gotas curtas.
export const SEC = 64;
// 0 = firme, 1 = escorre como xarope. T em °C
export const fluidity = (type, T) => clamp((T - creamInfo(type).set + 5) / (type === 'mirror' ? 13 : 20), 0, 1.25);
const seedDrips = r => { const d = [], n = Math.round(r * 20); for (let i = 0; i < n; i++) d.push({ a: (i + (Math.random() - 0.5) * 0.62) / n * TAU, len: 0, w: 0.055 + Math.random() * 0.045, s: 0.3 + Math.random() ** 1.6 * 1.15, v: 0 }); return d; };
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
// ---------------------------------------------------------------- malha
// O líquido na lateral é um campo de espessura T(ângulo, descida): a aba do topo e cada dedo se fundem por máximo suave.
// Onde T fica negativo a malha mergulha no creme, então o contorno sai do próprio encontro das superfícies: arcos entre os dedos, pescoço fino e gota cheia na ponta.
// As colunas de cada dedo abrem e fecham junto com ele, então o contorno corre por uma coluna e não serrilha.
const COLS = [0, 0.36, 0.68, 0.9, 1, 1.14, 1.6, 2.3], COLS_LOW = [0, 0.7, 1, 1.18, 2.2], CM = 2.4;
const smax = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.max(a, b) + h * h * k * 0.25; };
export function createGlazeSkin(G, field, material, { detail = 1, bump = null } = {}) {
  const per = G.r * G.o.len, low = detail < 0.8, angs = [], D = G.drips.map(d => { const u = hash(d.a * 53.1 + 1.7), v = hash(d.a * 91.7 + 4.1); let l = 0; for (let k = -3; k < 3; k++) { const a = d.a + k * 0.03, b = a + 0.03, p = rho(G.sh, a), q = rho(G.sh, b); l += Math.hypot(Math.sin(b) * q - Math.sin(a) * p, Math.cos(b) * q - Math.cos(a) * p); } /* per: comprimento de contorno por radiano neste ponto (nas quinas do coração e do quadrado ele cresce muito) */ return { per: Math.max(G.r * 0.5, l / 0.18 * G.r), d, w: d.w * (0.5 + 0.62 * u), ph: v * TAU, am: 0.004 + 0.012 * v, th: 0.85 + 0.4 * u }; });
  D.sort((p, q) => p.d.a - q.d.a); D.forEach((q, i) => { const gap = o => { const x = Math.abs(wrapPi(o.d.a - q.d.a)) * q.per; return D.length > 1 ? Math.max(0.012, x * q.w / (q.w + o.w)) : 9; }; q.R = gap(D[(i + 1) % D.length]); q.L = gap(D[(i + D.length - 1) % D.length]); });
  const nb = low ? 48 : Math.round(110 * detail); for (let i = 0; i < nb; i++) { const a = i / nb * TAU; if (!D.some(q => Math.abs(wrapPi(a - q.d.a)) * q.per < q.w * CM + 0.012)) angs.push({ a, q: null, c: 0 }); }
  for (const q of D) for (const c of low ? COLS_LOW : COLS) for (const s of c ? [-1, 1] : [1]) { const x = Math.min(c * q.w, (s > 0 ? q.R : q.L) * 0.97 * c / CM); angs.push({ a: ((q.d.a + s * x / q.per) % TAU + TAU) % TAU, q, c: s * c }); }
  angs.sort((x, y) => x.a - y.a); angs.push({ ...angs[0], a: angs[0].a + TAU }); const A = angs.map(o => o.a);
  // largura do dedo na descida dn (e = quanto falta para a ponta)
  const widthAt = (q, dn, l, e) => { const w = q.w; let W = w * (1 + 1.25 * Math.exp(-dn / (0.045 + 0.3 * w))) * (1 - 0.2 * clamp(dn / (l * 0.6))) * (1 + 0.34 * Math.exp(-(((e - w * 1.1) / (w * 1.2)) ** 2))); if (e < w) W *= Math.sqrt(Math.max(0, 1 - (1 - e / w) ** 2)); return W; }, sway = (q, dn) => q.am * Math.sin(dn * 8 + q.ph) * Math.min(1, dn * 5);
  const near = A.map(a => D.filter(q => Math.abs(wrapPi(a - q.d.a)) * q.per < q.w * 3.4 + 0.05)), KT = low ? 5 : 7, KB = low ? 2 : 4, KL = low ? 4 : 6, KS = low ? 11 : 18, rows = KT + KB + KS, cols = A.length, n = cols * rows, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3).fill(1), g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3), Nn = new THREE.BufferAttribute(nor, 3), Cc = new THREE.BufferAttribute(col, 3);
  g.setAttribute('position', P); g.setAttribute('normal', Nn); g.setAttribute('color', Cc); g.setAttribute('aFx', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setIndex(new THREE.BufferAttribute(gridIndex(cols, rows, true), 1)); const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; m.raycast = () => {}; m.name = 'glaze';
  const O = outline(G.sh, 360), ring = (arr, a) => { const u = ((a / TAU) % 1 + 1) % 1 * SEC, i = Math.floor(u), f = u - i; return arr[i % SEC] * (1 - f) + arr[(i + 1) % SEC] * f; };
  // espessura do creme na lateral, interpolada como a própria pele
  const cream = (a, y) => { if (!field) return 0; const h = field.h, u = ((a / TAU) % 1 + 1) % 1 * NA, i = Math.floor(u), f = u - i, v = clamp(y / field.hs) * (NS - 1), j = Math.min(NS - 2, Math.floor(v)), k = v - j, q = (r, c) => h[r * NA + c % NA], t = (q(j, i) * (1 - f) + q(j, i + 1) * f) * (1 - k) + (q(j + 1, i) * (1 - f) + q(j + 1, i + 1) * f) * k; return Math.max(0, t) + (bump ? bump(Math.round(v), Math.round(u) % NA) : 0); };
  let t0 = 0.03; const fold = G.sh === 'heart';      // no vinco do coração os dois lados não podem se atravessar
  const thick = (a, dn, list, F, H) => {
    let t; { const lip = F >= H - 0.01 ? 9 : F + 0.012 * Math.sin(a * 7 + 1) + 0.01 * Math.sin(a * 17), e = lip - dn; t = e > 0 ? t0 * Math.sqrt(Math.min(1, e / 0.055)) : e * 0.7; }
    for (const q of list) { const l = q.d.len; if (l < 0.02) continue; const w = q.w, e = l >= H - 0.02 ? 1 : l - dn; const X = Math.abs(wrapPi(a - q.d.a) * q.per - sway(q, dn)); let s; if (e <= 0) s = -Math.hypot(e, X) * 0.7; else { const W = widthAt(q, dn, l, e), x = X / Math.max(W, 1e-4), mx = t0 * q.th * (0.95 + 0.75 * Math.exp(-(((e - w) / (w * 1.6)) ** 2))); s = x < 1 ? mx * Math.pow(1 - x * x, 0.62) : (1 - x) * W * 0.7; } t = smax(t, s, 0.022); }
    return Math.max(-0.035, t);
  };
  const s = { mesh: m, above: 0, level: 0,
    // quanto o líquido engrossa a lateral neste ponto (para apoiar adornos, bicos e granulado)
    sideT(a, y) { if (ring(G.top, a) <= 0.985) return 0; return Math.max(0, thick(a, s.y0 - y, D.filter(q => Math.abs(wrapPi(a - q.d.a)) * q.per < q.w * 3), ring(G.film, a), G.H)); },
    update() {
      const H = G.H, r = G.r, edge = topY(G.sh, 1) * H, f = clamp(G.fluid), rr = Math.min(0.05, H * 0.2); t0 = G.type === 'mirror' ? 0.02 : 0.034 - 0.012 * f;
      let lv = 0, mx = 0; if (field) { for (let i = NS * NA; i < field.h.length; i++) { lv += field.h[i]; mx += field.h[i] ** 2; } const c = NT * NA; lv /= c; lv += Math.sqrt(Math.max(0, mx / c - lv * lv)) * 1.6; } s.level = lv + t0; const y0 = s.y0 = edge + lv + t0 - rr;
      const yAt = (x, z) => { const fr = clamp(Math.hypot(x, z) / Math.max(1e-6, r * rho(G.sh, Math.atan2(x, z)))); return (field ? field.yTop(fr) : H * topY(G.sh, fr)) + lv; };
      for (let i = 0; i < cols; i++) { const a = A[i], oi = Math.round((a / TAU) % 1 * 360) % 360, dx = Math.sin(a) * rho(G.sh, a), dz = Math.cos(a) * rho(G.sh, a), nx = O.nx[oi], nz = O.nz[oi], tp = clamp(ring(G.top, a)), spill = tp > 0.985, F = Math.min(H, ring(G.film, a)), list = near[i], bx = G.c[0], bz = G.c[1]; let v = i;
        const put = (x, y, z, k = 1) => { if (fold) x = dx < -1e-4 ? Math.min(0, x) : dx > 1e-4 ? Math.max(0, x) : 0; const c = v * 3, ao = s.above && y > y0 ? 1 - 0.5 * Math.exp(-Math.max(0, Math.hypot(x, z) - s.above) / 0.1) : k; pos[c] = x; pos[c + 1] = y; pos[c + 2] = z; col[c] = col[c + 1] = col[c + 2] = ao; v += cols; };
        if (!spill) { let x = 0, z = 0, y = 0; for (let k = 0; k < KT; k++) { const u = k / (KT - 1), e = u * tp; x = mix(bx, dx * r, e); z = mix(bz, dz * r, e); y = yAt(x, z); put(x, y + (k === KT - 1 ? -0.004 : t0 * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, u * 1.12)) ** 0.5)), z); } for (let k = 0; k < KB + KS; k++) put(x, y - 0.03, z); continue; }
        const T0 = thick(a, 0, list, F, H), out = cream(a, edge) + T0, ex = dx * r + nx * (out - rr), ez = dz * r + nz * (out - rr); for (let k = 0; k < KT; k++) { const u = (k / (KT - 1)) ** 0.8, x = mix(bx, ex, u), z = mix(bz, ez, u); put(x, yAt(x, z) + t0, z); }
        for (let k = 1; k <= KB; k++) { const w = k / KB * Math.PI / 2; put(dx * r + nx * (out - rr + rr * Math.sin(w)), y0 + rr * Math.cos(w), dz * r + nz * (out - rr + rr * Math.sin(w))); }
        const { q, c } = angs[i], lip = Math.min(y0 - 0.004, F + 0.05), l = q && q.d.len > 0.02 ? q.d.len : 0, L = Math.min(y0 - 0.002, l && Math.abs(c) < 1.2 ? Math.max(lip + 0.01, l + 0.012) : lip + 0.01);
        for (let k = 1; k <= KS; k++) { const u = (k - KL) / (KS - KL), dn = k <= KL ? lip * k / KL : lip + (L - lip) * (1 - (1 - u) ** 1.9), y = y0 - dn; let b = a, kx = nx, kz = nz, rx = dx, rz = dz;
          if (l) { const lq = Math.min(y0 - 0.004, ring(G.film, q.d.a) + 0.05), fz = clamp((dn - lq) / 0.05), fr = fz * fz * (3 - 2 * fz) /* dentro do filme a gota não aparece: as colunas seguem retas e só se fecham abaixo da borda */, e = l >= H - 0.02 ? 1 : l - dn, W = mix(q.w, e > 0 ? widthAt(q, dn, l, e) : 0, fr), sg = Math.sign(c), ac = Math.abs(c), side = sg > 0 ? q.R : q.L, out = Math.max(CM * q.w, W * 1.1 + 0.01), x = Math.min(ac <= 1 ? ac * W : mix(W, out, (ac - 1) / (CM - 1)), side * 0.97 * (ac / CM) ** 0.6); b = q.d.a + (sg * x + sway(q, dn) * fr) / q.per; const bi = (Math.round(b / TAU * 360) % 360 + 360) % 360, R = rho(G.sh, b); kx = O.nx[bi]; kz = O.nz[bi]; rx = Math.sin(b) * R; rz = Math.cos(b) * R; }
          let t = thick(b, dn, list, F, H); if (t > 0 && L > y0 - 0.02) t += Math.min(0.13, G.foot) * Math.max(0, 1 - y / 0.09) ** 2 * (0.75 + 0.25 * Math.sin(b * 9) * Math.sin(b * 4 + 1)); const h = cream(b, y) + t; put(rx * r + kx * h, y, rz * r + kz * h); }
      }
      gridNormals(pos, nor, cols, rows); for (let i = 0; i < nor.length; i++) nor[i] = -nor[i]; for (let i = 0; i < cols; i++) { nor[i * 3] = nor[i * 3 + 2] = 0; nor[i * 3 + 1] = 1; } P.needsUpdate = Nn.needsUpdate = Cc.needsUpdate = true; g.boundingSphere = null; return s;
    }, dispose() { g.dispose(); m.removeFromParent(); } };
  return s.update();
}
