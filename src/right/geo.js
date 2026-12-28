// Transforma uma PEÇA (JSON) em malha. Lâmina: y = normal, u = x, v = -z. Sólido: espinha com raios.
// Campos da lâmina: c+s (cortador e tamanho) ou o:[contorno, furos...]; th espessura; cu concha; cr borda virada; fr babado; te borda fina; w abraço; fo vinco; b:[âng, giro] curvatura; tw torção
// ro:[ordem,total,raio] pétala na flor (flower.js), op abertura extra em graus; bo laço; wv:[altura,ondas] fita ondulada; et:[cor,força] borda tingida; gl brilho
// Campos do sólido: p:[[x,y,z]..], r:[..], f achatado, pl:[[nx,ny,nz,d]] cortes
// Comuns: y pasta, cl cor, mb:[cor, 0..1] mármore, tx textura, d:[[x,y,z,raio,fundo]..] marcas, pt:[[x,y,z,raio,cor,força]..] pó, dt:[[x,y,z,raio,cor]..] pintas, m lugar
import * as THREE from 'three';
import { cut, outline, nearest, box, centroid, densify, clamp, lerp, sm, decM } from './shapes.js';
import { cellOf } from './atlas.js'; import { petalBend, bowBend } from './flower.js';
// no Baixo, pétala e fita viram folha simples: menos triângulos com a mesma silhueta
let LOW = false; export const setLow = v => { LOW = v; };
const LOOK = { fondant: [0.56, 0.42], gumpaste: [0.5, 0.85], marzipan: [0.6, 0.35], pastillage: [0.82, 0.18], modelchoc: [0.32, 0.12] };
const tmpC = new THREE.Color(), cc = new Map();
export const col = h => { let c = cc.get(h); if (!c) { c = tmpC.set(h).toArray(); if (cc.size > 400) cc.clear(); cc.set(h, c); } return c; };
// ---- triangulação 2D (memorizada por contorno) ----
const M2 = new Map();
// pontos no meio de um lado reto: um fio de cabelo para dentro, senão a triangulação os ignora e a dobra abre fendas
const dedupe = l => { const r = l.filter((p, i) => { const q = l[(i + 1) % l.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; }); return r.length > 2 ? r : l; };
const bow = l => l.map((p, i) => { const a = l[(i - 1 + l.length) % l.length], b = l[(i + 1) % l.length], x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y) || 1, s = ((p[0] - a[0]) * y - (p[1] - a[1]) * x) / L; return Math.abs(s) < 1e-4 ? new THREE.Vector2(p[0] - y / L * 2e-4, p[1] + x / L * 2e-4) : new THREE.Vector2(...p); });
function mesh2(key, o, h, detail) {
  o = dedupe(o); h = h.map(dedupe);
  const k = key + '|' + detail; let r = M2.get(k); if (r) return r;
  const b = box(o), size = Math.max(b.w, b.h), c = centroid(o), P = [], T = [], E = [], A = [], rim = [];
  if (key.startsWith('strip@') || key.startsWith('band@')) { const nu = [14, 26, 44][detail], nv = b.w / b.h > 5 ? [2, 3, 5][detail] : [4, 6, 9][detail], id = (i, j) => j * (nu + 1) + i, per = 2 * (b.w + b.h);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const x = b.x0 + b.w * i / nu, y = b.y0 + b.h * j / nv; P.push([x, y]); E.push(1 - clamp(Math.min(x - b.x0, b.x1 - x, y - b.y0, b.y1 - y) / (b.h * 0.42))); A.push((x - b.x0 + (y - b.y0)) / per); if (i < nu && j < nv) T.push([id(i, j), id(i + 1, j), id(i + 1, j + 1)], [id(i, j), id(i + 1, j + 1), id(i, j + 1)]); }
    for (let i = 0; i < nu; i++) rim.push([id(i, 0), id(i + 1, 0)], [id(i + 1, nv), id(i, nv)]); for (let j = 0; j < nv; j++) rim.push([id(nu, j), id(nu, j + 1)], [id(0, j + 1), id(0, j)]); r = { P, T, E, A, rim, b, size, c, len: per }; M2.set(k, r); return r; }
  let star = !h.length && size / Math.max(1e-3, Math.min(b.w, b.h)) < 2.3; if (star) for (let i = 0; i < o.length; i++) { const p = o[i], q = o[(i + 1) % o.length]; if ((p[0] - c[0]) * (q[1] - c[1]) - (p[1] - c[1]) * (q[0] - c[0]) <= 1e-7) { star = false; break; } }
  if (star) {
    const out = densify(o, size * (detail ? 0.1 : 0.17)), n = out.length, R = detail > 1 ? [0.16, 0.34, 0.52, 0.68, 0.82, 0.93, 1] : detail ? [0.3, 0.58, 0.82, 1] : [0.5, 1];
    P.push(c); E.push(0); A.push(0); let L = 0; const ar = out.map((p, i) => { const q = out[(i + 1) % n], a = L; L += Math.hypot(q[0] - p[0], q[1] - p[1]); return a; });
    R.forEach((t, j) => { for (let i = 0; i < n; i++) { P.push([lerp(c[0], out[i][0], t), lerp(c[1], out[i][1], t)]); E.push(t); A.push(ar[i] / L); const a = 1 + j * n + i, q = 1 + j * n + (i + 1) % n; if (!j) T.push([0, a, q]); else T.push([a - n, a, q], [a - n, q, q - n]); if (j === R.length - 1) rim.push([a, q]); } });
  } else {
    const step = size * (detail > 1 ? 0.085 : detail ? 0.13 : 0.22), O = densify(o, step), H = h.map(x => { const y = densify(x, step); return THREE.ShapeUtils.isClockWise(y.map(p => new THREE.Vector2(...p))) ? y : y.reverse(); }), all = [O, ...H], v2 = all.map(bow);
    let base = 0; for (const l of all) { l.forEach((p, i) => { P.push(p); rim.push([base + i, base + (i + 1) % l.length]); }); base += l.length; }
    for (const f of THREE.ShapeUtils.triangulateShape(v2[0], v2.slice(1))) { const [i, j, l] = f, s = (P[j][0] - P[i][0]) * (P[l][1] - P[i][1]) - (P[j][1] - P[i][1]) * (P[l][0] - P[i][0]); if (Math.abs(s) > 1e-12) T.push(s > 0 ? [i, j, l] : [i, l, j]); }
    // divide lados longos (critério só do lado: a malha continua fechada)
    for (let it = 0; it < 6; it++) { const mid = new Map(), lim = step * 1.45, m = (a, b) => { const K = a < b ? a * 65536 + b : b * 65536 + a; if (mid.has(K)) return mid.get(K); const p = P[a], q = P[b]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) <= lim) { mid.set(K, -1); return -1; } P.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]); mid.set(K, P.length - 1); return P.length - 1; }; let any = false; const N = [];
      for (const [a, b, d] of T) { const x = m(a, b), y = m(b, d), z = m(d, a), n = (x >= 0) + (y >= 0) + (z >= 0); if (!n) { N.push([a, b, d]); continue; } any = true;
        if (n === 3) N.push([a, x, z], [x, b, y], [z, y, d], [x, y, z]); else { let q = [a, b, d], e = [x, y, z]; while (n === 1 ? e[0] < 0 : e[2] >= 0) { q = [q[1], q[2], q[0]]; e = [e[1], e[2], e[0]]; } if (n === 1) N.push([q[0], e[0], q[2]], [e[0], q[1], q[2]]); else N.push([e[0], q[1], e[1]], [q[0], e[0], e[1]], [q[0], e[1], q[2]]); } }
      T.length = 0; T.push(...N); for (let i = rim.length - 1; i >= 0; i--) { const x = m(...rim[i]); if (x >= 0) rim.splice(i, 1, [rim[i][0], x], [x, rim[i][1]]); } if (!any || P.length > 1600) break; }
    const reach = Math.min(b.w, b.h) * 0.42; for (const p of P) { const d = nearest(O, p[0], p[1]); let e = d.d; for (const l of H) e = Math.min(e, nearest(l, p[0], p[1]).d * 3); E.push(1 - clamp(e / reach)); A.push(d.s); }
  }
  r = { P, T, E, A, rim, b, size, c, len: nearest(o, 0, 0).len }; if (M2.size > 160) M2.clear(); M2.set(k, r); return r;
}
export const sheetBox = part => { const { o } = outline(part); return box(o); };
// meia extensão usada nas curvaturas (ângulo na borda = parâmetro)
function bender(part, b, size, kind) {
  const pet = kind === 'petal', vc = pet ? b.y0 + b.h * 0.52 : (b.y0 + b.y1) / 2, uc = pet ? 0 : (b.x0 + b.x1) / 2, half = size / 2, cu = part.cu || 0, w = part.w || 0, B = part.b, hw = Math.max(0.02, b.w / 2);
  const pn = kind === 'radial' && part.m ? cut(part.c).n : 0, lift = pn ? size * 0.13 * clamp(0.35 + cu) : 0;
  const ax = B ? [Math.cos(B[0]), Math.sin(B[0])] : null, L = B ? Math.abs(ax[0]) * b.w / 2 + Math.abs(ax[1]) * b.h / 2 : 1, kb = B ? B[1] / L : 0, close = B ? sm(2.3, 3.1, Math.abs(B[1])) : 0;
  return (u, v, e, arc, len, out) => {
    let x = u, y = v, h = 0; const v1 = clamp((v - b.y0) / (b.h || 1));
    if (cu) { const k = cu / half, dx = x - uc, dy = y - vc, d = Math.hypot(dx, dy), a = k * d, s = a > 1e-4 ? Math.sin(a) / a : 1; x = uc + dx * s; y = vc + dy * s; h += (1 - Math.cos(a)) / k; }
    if (lift) { const X = u - uc, Y = v - vc, a = Math.atan2(X, Y), k = Math.min(1, Math.hypot(X, Y) / half), c = Math.cos(a * pn / 2); h += lift * k * k * ((1 - c * c) * 0.9 - 0.25 * k * k + 0.42 * Math.sin(Math.round(a * pn / 6.2832) * 2.4 + 1) * k); }     // cada pétala com a sua canaleta e altura
    if (part.wv) { const q = clamp((u - b.x0) / (b.w || 1)), k = part.wv; h += k[0] * (1 - Math.cos(q * 6.2832 * k[1])) / 2; y += k[0] * 0.35 * Math.sin(q * 6.2832 * k[1] * 0.5); x = uc + (x - uc) * 0.86; if (k[2]) x += (q > 0.5 ? -1 : 1) * b.h * 0.55 * (1 - Math.abs(v - vc) / (b.h / 2)) * sm(0.86, 1, Math.abs(q - 0.5) * 2); }
    if (part.d) for (const [a, , c, R, D] of part.d) { const d2 = ((u - a) ** 2 + (v - c) ** 2) / R / R; if (d2 < 6) h -= D * Math.exp(-d2); }
    if (part.fo) h += part.fo * Math.min(Math.abs(u - uc), hw) * (kind === 'free' ? 1 : 1);
    if (part.fr) { const base = pet ? sm(0.12, 0.5, v1) : 1, n = Math.max(3, Math.round(len / (0.13 + size * 0.16))), t = arc * n * Math.PI * 2, A = part.fr * size * 0.075 * e * e * e * base; h += A * (Math.sin(t) + 0.55 * Math.sin(t * 1.62 + 1.3 + size * 9)); }
    if (part.cr) { const k = pet ? sm(0.45, 1, v1) : 1, c = part.cr * sm(0.45, 1, e) * k; h -= c * size * 0.17; if (pet) y -= c * size * 0.07; }
    if (w) { const k = w / hw, R = 1 / k, a = (x - uc) * k; x = uc + Math.sin(a) * (R - h); h = R - Math.cos(a) * (R - h); }
    if (B) { const X = x - uc, Y = y - vc; let t = X * ax[0] + Y * ax[1], s = -X * ax[1] + Y * ax[0]; if (part.tw) { const a = part.tw * t / L, S = Math.sin(a), C = Math.cos(a); [s, h] = [s * C - h * S, s * S + h * C]; }
      if (Math.abs(kb) > 1e-4) { const R = 1 / kb, a = t * kb; t = Math.sin(a) * (R - h); h = R - Math.cos(a) * (R - h); if (close) { const H = 2 / Math.abs(kb), z = clamp(Math.abs(h) / H); t *= 1 - close * (0.34 + 0.3 * z); h *= 1 + 0.25 * close; } }
      x = uc + t * ax[0] - s * ax[1]; y = vc + t * ax[1] + s * ax[0]; }
    out[0] = x; out[1] = h; out[2] = -y;
  };
}
const NV = n => new Float32Array(n * 3);
function vnormals(P, T, n) { const N = NV(n); for (let i = 0; i < T.length; i += 3) { const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3, x1 = P[b] - P[a], y1 = P[b + 1] - P[a + 1], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], y2 = P[c + 1] - P[a + 1], z2 = P[c + 2] - P[a + 2], x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2; for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z; } } for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }
function sheet(part, detail) {
  const { o, h, kind } = outline(part), m = mesh2(part.c ? part.c + '@' + part.s.toFixed(3) : part.o.join('.'), o, h, detail), n = m.P.length, bend = part.ro ? petalBend(part, m.b, m.size) : part.bo ? bowBend(part, m.b) : bender(part, m.b, m.size, kind), mid = NV(n), out = [0, 0, 0], T = m.T.flat();
  for (let i = 0; i < n; i++) { bend(m.P[i][0], m.P[i][1], m.E[i], m.A[i], m.len, out); mid.set(out, i * 3); }
  const N = vnormals(mid, T, n), th = part.th, thin = clamp((part.te || 0) + (part.fr || 0) * 0.6, 0, 0.85), single = detail < 2 && (th < 0.02 || LOW && (part.ro || part.bo || part.wv)), R = m.rim.length, tot = single ? n : n * 2 + R;
  const pos = NV(tot), nor = NV(tot), rest = NV(tot), uv = new Float32Array(tot * 2), edge = new Float32Array(tot), idx = [], O = NV(n);
  const pet = kind === 'petal', uvOf = p => pet ? [clamp((p[0] - m.b.x0) / (m.b.w || 1)), clamp((p[1] - m.b.y0) / (m.b.h || 1))] : [0.5 + (p[0] - (m.b.x0 + m.b.x1) / 2) / m.size, 0.5 + (p[1] - (m.b.y0 + m.b.y1) / 2) / m.size];
  for (let i = 0; i < n * 3; i += 3) if (!(N[i] * N[i] + N[i + 1] * N[i + 1] + N[i + 2] * N[i + 2] > 0.5)) { N[i] = N[i + 2] = 0; N[i + 1] = 1; }
  for (const [a, b] of m.rim) { const i = a * 3, j = b * 3, tx = mid[j] - mid[i], ty = mid[j + 1] - mid[i + 1], tz = mid[j + 2] - mid[i + 2]; for (const k of [i, j]) { O[k] += ty * N[k + 2] - tz * N[k + 1]; O[k + 1] += tz * N[k] - tx * N[k + 2]; O[k + 2] += tx * N[k + 1] - ty * N[k]; } }
  for (let i = 0; i < n * 3; i += 3) { const l = Math.hypot(O[i], O[i + 1], O[i + 2]); if (l > 1e-9) { O[i] /= l; O[i + 1] /= l; O[i + 2] /= l; } }
  const put = (k, i, s, q) => { const t = th * (1 - thin * m.E[i] ** 3) / 2, a = i * 3; let l = 0; const nn = [0, 1, 2].map(j => { const x = s * N[a + j] + O[a + j] * q; l += x * x; return x; }); l = Math.sqrt(l) || 1; for (let j = 0; j < 3; j++) { pos[k * 3 + j] = mid[a + j] + N[a + j] * s * t + (s ? 0 : O[a + j] * t * 0.75); nor[k * 3 + j] = nn[j] / l; } rest[k * 3] = m.P[i][0]; rest[k * 3 + 2] = m.P[i][1]; uv.set(uvOf(m.P[i]), k * 2); edge[k] = m.E[i]; };
  const tq = 0.1 + 0.7 * clamp((th - 0.012) / 0.06);
  if (single) { for (let i = 0; i < n; i++) put(i, i, 1, 0); idx.push(...T); }
  else { for (let i = 0; i < n; i++) { put(i, i, 1, tq); put(n + i, i, -1, tq); } for (let i = 0; i < T.length; i += 3) idx.push(T[i], T[i + 1], T[i + 2], n + T[i], n + T[i + 2], n + T[i + 1]);
    const at = new Map(); m.rim.forEach(([a], k) => { at.set(a, n * 2 + k); put(n * 2 + k, a, 0, 1); }); for (const [a, b] of m.rim) { const p = at.get(a), q = at.get(b); idx.push(a, p, q, a, q, b, p, n + a, n + b, p, n + b, q); } }
  return { pos, nor, rest, uv, edge, idx, kind, single, v0: m.b.y0, vh: m.b.h };
}
// ---- sólidos ----
const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
export function spine(part, sub = 3) { const p = part.p, r = part.r, n = p.length, P = [], R = []; if (n === 1) return { P: [p[0]], R: [r[0]] }; for (let i = 0; i < n - 1; i++) for (let k = 0; k < sub; k++) { const t = k / sub, a = Math.max(0, i - 1), d = Math.min(n - 1, i + 2); P.push([0, 1, 2].map(j => cr(p[a][j], p[i][j], p[i + 1][j], p[d][j], t))); R.push(Math.max(0.004, cr(r[a], r[i], r[i + 1], r[d], t))); } P.push(p[n - 1]); R.push(r[n - 1]); return { P, R }; }
// miolo de rosa fechado: pétalas enroladas em espiral, cada volta por cima da anterior
const whorl = (q, t) => { const x = q / 6.2832 * 2 + t * 2.6, s = x - Math.floor(x); return 1 + (Math.pow(s, 1.6) * 0.34 - 0.1 - sm(0.9, 1, s) * 0.24) * sm(0.05, 0.4, t) * (1 - sm(0.93, 1, t) * 0.6); };
function tube(part, detail, bud = false) {
  const fine = part.d?.length ? 1.5 : bud ? 1.8 : 1, seg = Math.round((detail > 1 ? 26 : detail ? 16 : 9) * fine), cap = Math.round((detail > 1 ? 7 : detail ? 4 : 3) * fine), { P, R } = spine(part, detail > 1 ? 4 : detail ? 2 : 1), n = P.length;
  const V = new THREE.Vector3(), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), rows = [], tan = i => { const p = P[Math.max(0, i - 1)], q = P[Math.min(n - 1, i + 1)]; return n === 1 ? t.set(0, 1, 0) : t.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize(); };
  tan(0); a.set(0, 1, 0); if (Math.abs(t.y) > 0.9) a.set(1, 0, 0); a.addScaledVector(t, -a.dot(t)).normalize(); b.crossVectors(t, a);
  const ring = (c, off, r) => rows.push({ c: [c[0] + t.x * off, c[1] + t.y * off, c[2] + t.z * off], r, a: a.toArray(), b: b.toArray() });
  // calotas: elipse que emenda sem quina na inclinação do raio
  for (let i = 0; i < cap; i++) { const q = i / cap * Math.PI / 2; ring(P[0], -Math.cos(q) * R[0], Math.sin(q) * R[0]); }
  for (let i = 0; i < n; i++) { tan(i); a.addScaledVector(t, -a.dot(t)).normalize(); b.crossVectors(t, a); ring(P[i], 0, R[i]); }
  for (let i = cap - 1; i >= 0; i--) { const q = i / cap * Math.PI / 2; ring(P[n - 1], Math.cos(q) * R[n - 1], Math.sin(q) * R[n - 1]); }
  const rowsN = rows.length, tot = (rowsN - 2) * seg + 2, pos = NV(tot), rest = NV(tot), uv = new Float32Array(tot * 2), idx = [], id = (j, i) => j === 0 ? 0 : j === rowsN - 1 ? tot - 1 : 1 + (j - 1) * seg + (i % seg + seg) % seg, f = part.f ?? 1;
  let L = 0; const arc = rows.map((w, j) => { if (j) L += Math.hypot(...[0, 1, 2].map(k => w.c[k] - rows[j - 1].c[k])) + Math.abs(w.r - rows[j - 1].r) * 0.6; return L; });
  rows.forEach((w, j) => { for (let i = 0; i < seg; i++) { const q = i / seg * Math.PI * 2, bf = bud ? whorl(q, j / (rowsN - 1)) : 1, C = Math.cos(q) * w.r * bf, S = Math.sin(q) * w.r * bf, k = id(j, i); V.set(...[0, 1, 2].map(z => w.c[z] + w.a[z] * C + w.b[z] * S)); V.y *= f; V.toArray(pos, k * 3); uv[k * 2] = 1 - Math.abs(i / seg * 2 - 1); uv[k * 2 + 1] = arc[j] / L; if (j === 0 || j === rowsN - 1) break; } });
  for (let j = 0; j < rowsN - 1; j++) for (let i = 0; i < seg; i++) { if (j > 0) idx.push(id(j, i), id(j, i + 1), id(j + 1, i)); if (j < rowsN - 2) idx.push(id(j, i + 1), id(j + 1, i + 1), id(j + 1, i)); }
  if (part.pl) for (const [x, y, z, d] of part.pl) for (let i = 0; i < tot * 3; i += 3) { const s = pos[i] * x + pos[i + 1] * y + pos[i + 2] * z - d; if (s > 0) { pos[i] -= x * s; pos[i + 1] -= y * s; pos[i + 2] -= z * s; } }
  rest.set(pos); let nor = vnormals(pos, idx, tot); if (part.d) { const o = nor; for (let i = 0; i < tot * 3; i += 3) { let s = 0; for (const [x, y, z, Q, D] of part.d) { const d2 = ((rest[i] - x) ** 2 + (rest[i + 1] - y) ** 2 + (rest[i + 2] - z) ** 2) / Q / Q; if (d2 < 6) s += D * Math.exp(-d2); } if (s) { s = clamp(s, -0.5, 0.35); pos[i] -= o[i] * s; pos[i + 1] -= o[i + 1] * s; pos[i + 2] -= o[i + 2] * s; } } nor = vnormals(pos, idx, tot); }
  return { pos, nor, rest, uv, edge: new Float32Array(tot), idx, kind: 'solid', v0: 0, vh: 1 };
}
// ruído barato para o mármore
const wav = (x, y, z) => Math.sin(x * 17 + Math.sin(y * 13 + z * 5) * 2.1 + Math.sin(z * 9) * 1.3) * 0.5 + Math.sin(y * 21 + x * 6 + Math.sin(z * 15) * 1.7) * 0.5;
// pétala já presa à flor: a pasta fina cede sozinha, então ganha concha, borda afinada e virada para fora (mais nas de fora). Só no desenho; o que o jogador modelou a mais prevalece.
const drape = p => { const o = clamp(1 - (p.w || 0) / 1.15), M = Math.max; return { ...p, cu: M(p.cu || 0, 0.38 + 0.25 * o), cr: M(p.cr || 0, 0.35 + 0.6 * o), fr: M(p.fr || 0, 0.06 + 0.12 * o), te: M(p.te || 0, 0.7), th: Math.min(p.th, 0.03), tx: p.tx || 'petal' }; };
// peça pronta em coordenadas próprias, já com cor e material por vértice
export function build(part, detail = 2, bud = false) {
  if (part.pe && !part.ro && part.k === 's' && part.c) part = drape(part);
  const g = part.k === 't' ? tube(part, detail, bud) : sheet(part, detail), n = g.pos.length / 3, C = NV(n), A = NV(n), U = new Float32Array(n * 2), base = col(part.cl), mb = part.mb && col(part.mb[0]), look = part.gl ? [1 - part.gl, 0.3] : LOOK[part.y] || LOOK.fondant, et = part.et && [col(part.et[0]), part.et[1]], cell = cellOf(part.tx || (part.dr > 0.5 && part.kn < 0.3 ? 'crack' : 'smooth')), thinGlow = part.k === 's' ? 1 + clamp((0.04 - part.th) * 18, 0, 0.7) : 0.8;
  const pts = part.pt?.map(p => ({ p, c: col(p[4]), au: p[4] === GOLD }));
  for (let i = 0; i < n; i++) {
    const a = i * 3, x = g.rest[a], y = g.rest[a + 1], z = g.rest[a + 2]; let r = base[0], gg = base[1], b = base[2], metal = 0;
    if (mb) { const k = sm(-0.15, 0.35, wav(x * 1.6, y * 1.6, z * 1.6)) * part.mb[1]; r = lerp(r, mb[0], k); gg = lerp(gg, mb[1], k); b = lerp(b, mb[2], k); }
    let s = 1; if (g.kind === 'petal') { /* pétala: base mais saturada, corpo limpo e borda fina que clareia com a luz */ const t = clamp((z - g.v0) / g.vh), d = (1 - sm(0, 0.55, t)) * 0.5, w = (g.edge[i] ** 3) * 0.22 * sm(0.3, 0.8, t) + 0.05 * t; r *= 1 - d * (1 - r * 0.85); gg *= 1 - d * (1 - gg * 0.85); b *= 1 - d * (1 - b * 0.85); r = lerp(r, 1, w); gg = lerp(gg, 1, w); b = lerp(b, 1, w); } else s = 1 + g.edge[i] ** 4 * 0.05;
    if (et) { const k = sm(0.62, 0.97, g.edge[i]) * et[1]; r = lerp(r, et[0][0], k); gg = lerp(gg, et[0][1], k); b = lerp(b, et[0][2], k); }
    if (pts) for (const { p, c, au } of pts) { const d2 = ((x - p[0]) ** 2 + (y - p[1]) ** 2 + (z - p[2]) ** 2) / p[3] / p[3]; if (d2 < 5) { const k = p[5] * Math.exp(-d2 * d2 * 0.7); r = lerp(r, c[0], k); gg = lerp(gg, c[1], k); b = lerp(b, c[2], k); if (au) metal = Math.max(metal, k); } }
    C[a] = r * s; C[a + 1] = gg * s; C[a + 2] = b * s; A[a] = metal; A[a + 1] = lerp(look[0], 0.3, metal); A[a + 2] = look[1] * thinGlow * (1 - metal);
    U[i * 2] = (cell[0] + 0.05 + 0.9 * clamp(g.uv[i * 2])) / 4; U[i * 2 + 1] = 1 - (cell[1] + 0.95 - 0.9 * clamp(g.uv[i * 2 + 1])) / 4;
  }
  let G = { pos: g.pos, nor: g.nor, rest: g.rest, col: C, mat: A, uv: U, idx: g.idx, kind: g.kind, single: g.single };
  if (part.dt?.length) G = dots(G, part.dt, look, detail);
  let y0 = 1e9, y1 = -1e9, rr = 0; for (let i = 0; i < G.pos.length; i += 3) { y0 = Math.min(y0, G.pos[i + 1]); y1 = Math.max(y1, G.pos[i + 1]); rr = Math.max(rr, Math.hypot(G.pos[i], G.pos[i + 2])); } G.y0 = y0; G.y1 = y1; G.rad = rr; return G;
}
export const GOLD = '#e8b33c';
function dots(G, dt, look, detail) {
  const S = detail > 1 ? 14 : 8, n = G.pos.length / 3, tot = n + dt.length * (S + 1), o = { ...G, idx: G.idx.slice() }; for (const k of ['pos', 'nor', 'rest', 'col', 'mat']) { o[k] = NV(tot); o[k].set(G[k]); } o.uv = new Float32Array(tot * 2); o.uv.set(G.uv); const N = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), sc = cellOf('smooth');
  dt.forEach(([x, y, z, r, h], q) => { let bd = 1e9, bi = 0; for (let i = 0; i < n; i++) { const d = (G.rest[i * 3] - x) ** 2 + (G.rest[i * 3 + 1] - y) ** 2 + (G.rest[i * 3 + 2] - z) ** 2; if (d < bd) { bd = d; bi = i; } } N.fromArray(G.nor, bi * 3); c.fromArray(G.pos, bi * 3); const sh = G.kind !== 'solid', ox = x - G.rest[bi * 3], oy = sh ? 0 : y - G.rest[bi * 3 + 1], oz = sh ? -(z - G.rest[bi * 3 + 2]) : z - G.rest[bi * 3 + 2]; a.set(ox, oy, oz); a.addScaledVector(N, -a.dot(N)); c.add(a); a.set(0, 1, 0); if (Math.abs(N.y) > 0.9) a.set(1, 0, 0); a.addScaledVector(N, -a.dot(N)).normalize(); b.crossVectors(N, a); const k0 = n + q * (S + 1), C = col(h), au = h === GOLD;
    for (let i = 0; i <= S; i++) { const k = k0 + i, w = i ? (i - 1) / S * Math.PI * 2 : 0, R = i ? r : 0, p = [0, 1, 2].map(j => c.getComponent(j) + (a.getComponent(j) * Math.cos(w) + b.getComponent(j) * Math.sin(w)) * R + N.getComponent(j) * (i ? 0.002 : 0.004 + r * 0.12)); o.pos.set(p, k * 3); o.nor.set(i ? [0, 1, 2].map(j => (N.getComponent(j) * 0.8 + (a.getComponent(j) * Math.cos(w) + b.getComponent(j) * Math.sin(w)) * 0.6)) : N.toArray(), k * 3); o.rest.set([x, y, z], k * 3); o.col.set(C, k * 3); o.mat.set([au ? 1 : 0, 0.22, look[1] * 0.3], k * 3); o.uv.set([(sc[0] + 0.5) / 4, 1 - (sc[1] + 0.5) / 4], k * 2); if (i) o.idx.push(k0, k, k0 + 1 + i % S); } });
  return o;
}
const mt = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1), v3 = new THREE.Vector3();
export const matOf = (m, out = new THREE.Matrix4()) => { const a = decM(m); return out.compose(p3.set(a[0], a[1], a[2]), q4.set(a[3], a[4], a[5], a[6]), s3); };
const cache = new WeakMap(); export const stale = part => cache.delete(part);
export const cached = (part, detail, bud = false) => { let c = cache.get(part); if (!c || c.detail !== detail || c.bud !== bud) { c = build(part, detail, bud); c.detail = detail; c.bud = bud; cache.set(part, c); } return c; };
// sombra entre pétalas: quanto cada vértice está abaixo do contorno superior da flor; a luz que rebate dentro dela mantém a cor viva
const GN = 18, top = new Float32Array(GN * GN), soft = new Float32Array(GN * GN);
function nest(P, C, n) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n * 3; i += 3) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); z0 = Math.min(z0, P[i + 2]); z1 = Math.max(z1, P[i + 2]); }
  const sx = (GN - 1) / (x1 - x0 || 1), sz = (GN - 1) / (z1 - z0 || 1), H = Math.max(0.06, Math.min(x1 - x0, z1 - z0, (y1 - y0) * 1.6) * 0.34); if (y1 - y0 < 0.04) return; top.fill(y0);
  for (let i = 0; i < n * 3; i += 3) { const k = Math.round((P[i + 2] - z0) * sz) * GN + Math.round((P[i] - x0) * sx); if (P[i + 1] > top[k]) top[k] = P[i + 1]; }
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { let s = 0, w = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= GN || y >= GN) continue; const q = 3 - Math.max(Math.abs(a), Math.abs(b)); s += top[y * GN + x] * q; w += q; } soft[j * GN + i] = s / w; }
  for (let i = 0; i < n * 3; i += 3) { const d = Math.max(0, soft[Math.round((P[i + 2] - z0) * sz) * GN + Math.round((P[i] - x0) * sx)] - P[i + 1]) / H, ao = 0.5 + 0.5 / (1 + 1.3 * d * d); for (let c = 0; c < 3; c++) { const v = C[i + c]; C[i + c] = v * Math.pow(ao, 1.25 - 0.95 * Math.min(1, v)); } }
}
// junta as peças numa só malha. ranges: início de cada peça na lista de vértices
export function merge(parts, detail = 2, keep = true) {
  const wraps = parts.reduce((s, p) => s + (p.pe || p.c === 'rose' ? 1 : 0), 0), G = parts.map(p => { const bud = wraps > 1 && p.k === 't' && !p.tx && !p.d && Math.max(...p.r) < 0.2; return keep ? cached(p, detail, bud) : build(p, detail, bud); }); let nv = 0, ni = 0; for (const g of G) { nv += g.pos.length / 3; ni += g.idx.length; }
  const pos = NV(nv), nor = NV(nv), C = NV(nv), A = NV(nv), rest = NV(nv), uv = new Float32Array(nv * 2), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), ranges = []; let v = 0, k = 0;
  G.forEach((g, i) => { const n = g.pos.length / 3; matOf(parts[i].m, mt); const e = mt.elements; let sg = 1; /* folha simples: a normal fica do lado que se vê (de cima e de fora), senão a sombra a escurece */ if (g.single) { let s = 0; for (let j = 0; j < n * 3; j += 3) { const a = g.nor[j], b = g.nor[j + 1], c = g.nor[j + 2], x = e[0] * g.pos[j] + e[4] * g.pos[j + 1] + e[8] * g.pos[j + 2] + e[12], z = e[2] * g.pos[j] + e[6] * g.pos[j + 1] + e[10] * g.pos[j + 2] + e[14], l = Math.hypot(x, z) || 1; s += (e[1] * a + e[5] * b + e[9] * c) * 0.75 + ((e[0] * a + e[4] * b + e[8] * c) * x + (e[2] * a + e[6] * b + e[10] * c) * z) / l; } if (s < 0) sg = -1; } for (let j = 0; j < n * 3; j += 3) { const x = g.pos[j], y = g.pos[j + 1], z = g.pos[j + 2], a = g.nor[j], b = g.nor[j + 1], c = g.nor[j + 2], o = v * 3 + j; pos[o] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[o + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[o + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; nor[o] = (e[0] * a + e[4] * b + e[8] * c) * sg; nor[o + 1] = (e[1] * a + e[5] * b + e[9] * c) * sg; nor[o + 2] = (e[2] * a + e[6] * b + e[10] * c) * sg; }
    C.set(g.col, v * 3); A.set(g.mat, v * 3); rest.set(g.rest, v * 3); uv.set(g.uv, v * 2); for (let j = 0; j < g.idx.length; j++) idx[k + j] = g.idx[sg > 0 ? j : j - j % 3 + 2 - j % 3] + v; ranges.push(v); v += n; k += g.idx.length; });
  if (parts.length > 3) nest(pos, C, nv);
  const B = new THREE.BufferGeometry(), at = (a, s) => new THREE.BufferAttribute(a, s); B.setAttribute('position', at(pos, 3)); B.setAttribute('normal', at(nor, 3)); B.setAttribute('color', at(C, 3)); B.setAttribute('aMat', at(A, 3)); B.setAttribute('uv', at(uv, 2)); B.setIndex(at(idx, 1)); B.computeBoundingBox(); B.computeBoundingSphere(); B.userData = { ranges, rest };
  return B;
}
// ponto tocado -> peça e coordenada de repouso
export function restAt(hit) { const g = hit.object.geometry, { ranges, rest } = g.userData, f = hit.face, P = g.attributes.position, bc = THREE.Triangle.getBarycoord(hit.object.worldToLocal(v3.copy(hit.point)), p3.fromBufferAttribute(P, f.a).clone(), p3.fromBufferAttribute(P, f.b).clone(), p3.fromBufferAttribute(P, f.c).clone(), new THREE.Vector3()) || { x: 1, y: 0, z: 0 }; let i = ranges.length - 1; while (i > 0 && ranges[i] > f.a) i--; return { i, q: [0, 1, 2].map(k => rest[f.a * 3 + k] * bc.x + rest[f.b * 3 + k] * bc.y + rest[f.c * 3 + k] * bc.z) }; }
