// Tinta e aquarela das páginas: papel, molduras, ícones, bolos e gravuras de época. Tudo em canvas.
import { CREAMS, PASTES, BATTERS } from '../data/catalog.js';
export const PW = 768, PH = 1068, INK = '#3d2417', SOFT = '#7a5a45', RED = '#9c3b32', GOLD = '#b5832c';
export const SERIF = "Georgia, 'Times New Roman', serif";
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export const shade = (c, k) => { const t = k < 0 ? 0 : 255, a = Math.abs(k); return '#' + hex(c).map(v => Math.round(v + (t - v) * a).toString(16).padStart(2, '0')).join(''); };
let paperC = null;
export function setPaper(img) { paperC = null; if (img) { paperC = blank(); paperC.getContext('2d').drawImage(img, 0, 0, PW, PH); } }
const blank = () => { const c = document.createElement('canvas'); c.width = PW; c.height = PH; return c; };
export function paper(g) {
  if (!paperC) { paperC = blank(); const p = paperC.getContext('2d'), r = rnd(77); p.fillStyle = '#f4e8cf'; p.fillRect(0, 0, PW, PH);
    for (let i = 0; i < 26; i++) { const x = r() * PW, y = r() * PH, R = 60 + r() * 220, k = p.createRadialGradient(x, y, 0, x, y, R); k.addColorStop(0, `rgba(${r() > 0.5 ? '190,140,80' : '255,250,235'},.10)`); k.addColorStop(1, 'rgba(255,250,235,0)'); p.fillStyle = k; p.fillRect(0, 0, PW, PH); }
    for (let i = 0; i < 900; i++) { p.strokeStyle = `rgba(110,75,40,${0.03 + r() * 0.06})`; const x = r() * PW, y = r() * PH, a = r() * 6.3, l = 4 + r() * 16; p.beginPath(); p.moveTo(x, y); p.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); p.stroke(); }
    const v = p.createRadialGradient(PW / 2, PH / 2, PH * 0.32, PW / 2, PH / 2, PH * 0.72); v.addColorStop(0, 'rgba(120,75,30,0)'); v.addColorStop(1, 'rgba(120,75,30,.22)'); p.fillStyle = v; p.fillRect(0, 0, PW, PH); }
  g.drawImage(paperC, 0, 0, PW, PH);
}
// sombra da dobra: side = lado da lombada (-1 esquerda, 1 direita)
export function gutter(g, side) { const k = side < 0 ? g.createLinearGradient(0, 0, 90, 0) : g.createLinearGradient(PW, 0, PW - 90, 0); k.addColorStop(0, 'rgba(60,30,10,.42)'); k.addColorStop(0.4, 'rgba(60,30,10,.12)'); k.addColorStop(1, 'rgba(60,30,10,0)'); g.fillStyle = k; g.fillRect(0, 0, PW, PH); }
export function rule(g, x, y, w, c = GOLD) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w / 2 - 22, y); g.moveTo(x + w / 2 + 22, y); g.lineTo(x + w, y); g.stroke(); g.fillStyle = c; for (const d of [-12, 0, 12]) { g.beginPath(); g.arc(x + w / 2 + d, y, d ? 3 : 5, 0, 7); g.fill(); } }
export function frame(g, x, y, w, h, c = GOLD) { g.strokeStyle = c; g.lineWidth = 3; g.strokeRect(x, y, w, h); g.lineWidth = 1.2; g.strokeRect(x + 8, y + 8, w - 16, h - 16); g.fillStyle = c; for (const [a, b] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { g.beginPath(); g.arc(a, b, 6, 0, 7); g.fill(); } }
export function star(g, x, y, r, on, c = GOLD) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.44 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.lineWidth = 2; g.strokeStyle = c; if (on) { g.fillStyle = c; g.fill(); } g.stroke(); }
export function check(g, x, y, r, on, c = SOFT) { g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); if (on) { g.strokeStyle = RED; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - r * 0.5, y); g.lineTo(x - r * 0.08, y + r * 0.45); g.lineTo(x + r * 0.75, y - r * 0.7); g.stroke(); g.lineCap = 'butt'; } }
const line = (g, ...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
// ícones de 1 traço, centrados em 0,0 e com raio 1
const ICON = {
  home: g => { g.beginPath(); g.arc(0, 0.05, 0.62, 0, Math.PI); g.closePath(); g.stroke(); line(g, 0.1, -0.05, 0.7, -0.85); line(g, -0.3, 0.8, 0.3, 0.8); },
  column: g => { line(g, -0.6, -0.8, 0.6, -0.8); line(g, -0.6, 0.8, 0.6, 0.8); for (const x of [-0.35, 0, 0.35]) line(g, x, -0.7, x, 0.7); },
  cake: g => { g.strokeRect(-0.7, 0.1, 1.4, 0.6); g.strokeRect(-0.42, -0.4, 0.84, 0.5); line(g, 0, -0.42, 0, -0.85); line(g, -0.85, 0.75, 0.85, 0.75); },
  trophy: g => { g.beginPath(); g.moveTo(-0.45, -0.75); g.lineTo(0.45, -0.75); g.quadraticCurveTo(0.42, 0.2, 0, 0.25); g.quadraticCurveTo(-0.42, 0.2, -0.45, -0.75); g.stroke(); line(g, 0, 0.25, 0, 0.7); line(g, -0.4, 0.75, 0.4, 0.75); g.beginPath(); g.arc(-0.5, -0.4, 0.24, 1.2, 5); g.stroke(); g.beginPath(); g.arc(0.5, -0.4, 0.24, -1.9, 1.9); g.stroke(); },
  photo: g => { g.strokeRect(-0.75, -0.65, 1.5, 1.3); line(g, -0.7, 0.45, -0.2, -0.05, 0.15, 0.3, 0.4, 0.1, 0.72, 0.42); g.beginPath(); g.arc(0.32, -0.28, 0.15, 0, 7); g.stroke(); },
  setup: g => { for (const [y, x] of [[-0.5, 0.3], [0, -0.35], [0.5, 0.1]]) { line(g, -0.75, y, 0.75, y); g.beginPath(); g.arc(x, y, 0.17, 0, 7); g.fill(); } },
  oven: g => { g.strokeRect(-0.7, -0.75, 1.4, 1.5); g.strokeRect(-0.48, -0.2, 0.96, 0.7); line(g, -0.45, -0.42, 0.45, -0.42); },
  glass: g => { line(g, -0.5, -0.8, 0.5, -0.8, -0.45, 0.8, 0.45, 0.8, -0.5, -0.8); line(g, -0.6, -0.8, 0.6, -0.8); line(g, -0.6, 0.8, 0.6, 0.8); },
  fire: g => { g.beginPath(); g.moveTo(0, -0.85); g.bezierCurveTo(0.9, 0, 0.6, 0.8, 0, 0.8); g.bezierCurveTo(-0.6, 0.8, -0.8, 0.1, -0.25, -0.25); g.quadraticCurveTo(-0.1, 0, 0, -0.85); g.stroke(); },
  whisk: g => { for (const w of [0.12, 0.34, 0.55]) { g.beginPath(); g.ellipse(0, 0.25, w, 0.6, 0, 0, 7); g.stroke(); } line(g, 0, -0.35, 0, -0.95); },
  drop: g => { g.beginPath(); g.moveTo(0, -0.85); g.bezierCurveTo(0.8, 0.2, 0.55, 0.8, 0, 0.8); g.bezierCurveTo(-0.55, 0.8, -0.8, 0.2, 0, -0.85); g.stroke(); },
  spatula: g => { line(g, -0.8, 0.8, -0.2, 0.2); g.beginPath(); g.moveTo(-0.32, 0.08); g.lineTo(0.55, -0.8); g.quadraticCurveTo(0.95, -0.75, 0.8, -0.5); g.lineTo(-0.08, 0.32); g.closePath(); g.stroke(); },
  bag: g => { line(g, -0.6, -0.7, 0.6, -0.7, 0.12, 0.55, -0.12, 0.55, -0.6, -0.7); line(g, 0, 0.55, 0, 0.9); },
  flower: g => { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(Math.cos(i * 1.257 - 1.57) * 0.48, Math.sin(i * 1.257 - 1.57) * 0.48, 0.32, 0, 7); g.stroke(); } g.beginPath(); g.arc(0, 0, 0.18, 0, 7); g.fill(); },
  star: g => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 0.4 : 0.88; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.stroke(); }, ring: g => { g.beginPath(); g.arc(0, 0.25, 0.55, 0, 7); g.stroke(); line(g, -0.25, -0.75, 0.25, -0.75, 0, -0.32, -0.25, -0.75); },
  book: g => { line(g, 0, -0.55, 0, 0.7); line(g, 0, -0.55, -0.8, -0.7, -0.8, 0.55, 0, 0.7, 0.8, 0.55, 0.8, -0.7, 0, -0.55); }
};
export function icon(g, id, x, y, r, c = INK) { g.save(); g.translate(x, y); g.scale(r, r); g.strokeStyle = g.fillStyle = c; g.lineWidth = 0.12; g.lineJoin = g.lineCap = 'round'; (ICON[id] || ICON.star)(g); g.restore(); }
// bolo ilustrado a partir de recipe.build
export function drawCake(g, r, cx, base, maxW, maxH) {
  const B = r.build, col = id => id && (r.parts.find(p => p.type === id && p.kind !== 'layer')?.color || CREAMS[id]?.color || PASTES[id]?.color), wMax = Math.max(...B.tiers.map(t => t.r)), lh = 0.44, th = t => t.layers * lh + (t.fill ? (t.layers - 1) * 0.07 : 0), H = B.tiers.reduce((s, t) => s + th(t), 0) + 0.6, k = Math.min(maxW / (wMax * 2.5), maxH / H), rand = rnd(r.id.length * 991 + 7);
  g.save(); g.translate(cx, base); g.lineWidth = 2.4; g.strokeStyle = INK; g.lineJoin = 'round'; const e = 0.2;
  const ell = (y, R, fill) => { g.beginPath(); g.ellipse(0, y, R * k, R * k * e, 0, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); };
  const wall = (y0, y1, R, c) => { const a = R * k, q = g.createLinearGradient(-a, 0, a, 0); q.addColorStop(0, shade(c, -0.18)); q.addColorStop(0.35, shade(c, 0.25)); q.addColorStop(1, shade(c, -0.28)); g.fillStyle = q; g.beginPath(); g.moveTo(-a, y1); g.lineTo(-a, y0); g.ellipse(0, y0, a, a * e, 0, Math.PI, 0, true); g.lineTo(a, y1); g.ellipse(0, y1, a, a * e, 0, 0, Math.PI, true); g.closePath(); g.fill(); g.stroke(); };
  g.fillStyle = 'rgba(70,40,20,.18)'; g.beginPath(); g.ellipse(8, 14, wMax * 1.3 * k, wMax * 1.3 * k * e, 0, 0, 7); g.fill(); ell(6, wMax * 1.25, '#e9dcc0'); ell(0, wMax * 1.22, '#fbf5e6');
  let y = 0; const cakeC = BATTERS[r.parts.find(p => p.kind === 'layer').type].color, tops = [];
  for (const t of B.tiers) {
    const y0 = y, h = th(t) * k, coat = col(t.coat), hole = r.parts.some(p => p.pan === 'tube');
    if (coat) wall(y0, y0 - h, t.r, coat); else { let q = y0; for (let i = 0; i < t.layers; i++) { wall(q, q - lh * k, t.r * 0.97, cakeC); q -= lh * k; if (t.fill && i < t.layers - 1) { wall(q, q - 0.07 * k, t.r, col(t.fill)); q -= 0.07 * k; } } }
    y = y0 - h; const top = col(t.glaze) || coat || shade(cakeC, -0.12); ell(y, t.r * (coat ? 1 : 0.97), shade(top, 0.12));
    if (t.glaze) { const a = t.r * k * (coat ? 1.005 : 0.98), n = 11; g.fillStyle = top; g.beginPath(); g.moveTo(-a, y); for (let i = 0; i <= n; i++) { const an = Math.PI - i / n * Math.PI, X = Math.cos(an) * a, Y = y + Math.sin(an) * a * e, L = h * (0.2 + rand() * 0.45), w = a * 0.09; g.lineTo(X - w, Y + 2); g.quadraticCurveTo(X - w, Y + L, X, Y + L); g.quadraticCurveTo(X + w, Y + L, X + w, Y + 2); } g.lineTo(a, y); g.ellipse(0, y, a, a * e, 0, 0, Math.PI, true); g.closePath(); g.fill(); ell(y, t.r * 0.98, shade(top, 0.14)); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-a * 0.35, y - a * 0.04, a * 0.3, a * 0.05, -0.1, 0, 7); g.fill(); }
    if (hole) ell(y, 0.24, shade(top, -0.45));
    if (B.piping?.length) { const c = coat || col(t.fill) || '#fff2d6', n = Math.round(t.r * 16); for (const [Y, s] of [[y0, 1], [y, 0.85]]) for (let i = 0; i <= n; i++) { const an = Math.PI - i / n * Math.PI, X = Math.cos(an) * t.r * k, Z = Y + Math.sin(an) * t.r * k * e; g.fillStyle = shade(c, 0.3); g.lineWidth = 1.4; g.beginPath(); g.arc(X, Z, 0.075 * k * s, 0, 7); g.fill(); g.stroke(); } g.lineWidth = 2.4; }
    tops.push([y, t.r]);
  }
  const [ty, tr] = tops[tops.length - 1]; if (B.sprinkles?.length) for (let i = 0; i < 26; i++) { const a = rand() * 6.3, q = Math.sqrt(rand()) * tr * 0.8 * k, big = B.sprinkles.includes('berries') && i < 9; g.fillStyle = big ? '#b81d33' : ['#e9b949', '#a8703a', '#ffffff', '#d96b7c'][i % 4]; g.beginPath(); g.arc(Math.cos(a) * q, ty + Math.sin(a) * q * e - (big ? 0.05 * k : 0), big ? 0.085 * k : 3.2, 0, 7); g.fill(); if (big) { g.lineWidth = 1.4; g.stroke(); } }
  // flores e peças: no topo e em cascata
  const list = (B.adorns || []).flatMap(a => Array.from({ length: Math.min(5, a.min) }, () => a)); list.sort((a, b) => (b.type === 'leaf') - (a.type === 'leaf'));
  list.forEach((a, i) => { const n = list.length, c = a.color || '#f2a7b5', onTier = tops.length > 1 && i % 2 ? tops[(i >> 1) % (tops.length - 1)] : null, f = n > 1 ? i / (n - 1) * 2 - 1 : 0, X = onTier ? onTier[1] * k * (0.62 - 0.12 * (i % 3)) : f * tr * k * 0.62, Y = onTier ? onTier[0] + 0.02 * k : ty - 0.1 * k * (1 - Math.abs(f)), s = 0.2 * k; g.lineWidth = 1.8;
    if (a.type === 'candle') { const q = 0.5 * k; g.fillStyle = c; g.fillRect(X - 4, Y - q, 8, q); g.strokeRect(X - 4, Y - q, 8, q); g.fillStyle = '#f7a928'; g.beginPath(); g.ellipse(X, Y - q - 9, 5, 10, 0, 0, 7); g.fill(); return; }
    if (a.type === 'leaf') { g.fillStyle = c; g.beginPath(); g.ellipse(X, Y, s * 1.1, s * 0.42, f + 0.4, 0, 7); g.fill(); g.stroke(); return; }
    if (['ribbon', 'bow', 'lace', 'plaque', 'letters', 'figure', 'custom', 'fruit', 'pearl', 'butterfly'].includes(a.type)) { g.fillStyle = c; g.beginPath(); if (a.type === 'plaque' || a.type === 'letters') g.rect(X - s * 1.3, Y - s * 1.6, s * 2.6, s * 1.4); else if (['bow', 'butterfly', 'ribbon'].includes(a.type)) { g.ellipse(X - s * 0.7, Y - s * 0.4, s * 0.7, s * 0.42, 0.5, 0, 7); g.moveTo(X + s * 1.4, Y - s * 0.4); g.ellipse(X + s * 0.7, Y - s * 0.4, s * 0.7, s * 0.42, -0.5, 0, 7); } else g.arc(X, Y - s * 0.3, s * (a.type === 'pearl' ? 0.3 : 0.6), 0, 7); g.fill(); g.stroke(); return; }
    for (let q = 0; q < 6; q++) { g.fillStyle = shade(c, 0.2); g.beginPath(); g.arc(X + Math.cos(q * 1.047) * s * 0.55, Y - s * 0.3 + Math.sin(q * 1.047) * s * 0.45, s * 0.5, 0, 7); g.fill(); g.stroke(); } g.fillStyle = shade(c, -0.15); g.beginPath(); g.arc(X, Y - s * 0.3, s * 0.42, 0, 7); g.fill(); g.stroke(); });
  g.restore();
}
// gravura de cada época (desenho próprio; se era-N.jpg existir, ela entra no lugar)
export function drawEra(g, i, x, y, w, h, img) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); if (img) { const k = Math.max(w / img.width, h / img.height); g.drawImage(img, x + (w - img.width * k) / 2, y + (h - img.height * k) / 2, img.width * k, img.height * k); }
  else {
    const c = ['#d9a066', '#a08a70', '#c98f55', '#a9bcc4', '#8fa890', '#cbb98a', '#e0b7a8', '#c9a3b4'][i], q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, shade(c, 0.55)); q.addColorStop(1, shade(c, 0.1)); g.fillStyle = q; g.fillRect(x, y, w, h);
    g.strokeStyle = 'rgba(61,36,23,.12)'; g.lineWidth = 1; for (let k = 0; k < h; k += 7) line(g, x, y + k, x + w, y + k + Math.sin(k) * 2);
    g.translate(x + w / 2, y + h * 0.86); const s = h / 100; g.scale(s, s); g.strokeStyle = INK; g.fillStyle = '#f7ecd6'; g.lineWidth = 1.3; g.lineJoin = g.lineCap = 'round'; line(g, -110, 0, 110, 0); const poly = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.closePath(); g.fill(); g.stroke(); }, disc = (X, Y, a, b = a) => { g.beginPath(); g.ellipse(X, Y, a, b, 0, 0, 7); g.fill(); g.stroke(); };
    const bowl = (X, R, f) => { g.fillStyle = f; g.beginPath(); g.moveTo(X - R, -R * 0.9); g.quadraticCurveTo(X - R * 0.8, 0, X - R * 0.3, 0); g.lineTo(X + R * 0.3, 0); g.quadraticCurveTo(X + R * 0.8, 0, X + R, -R * 0.9); g.closePath(); g.fill(); g.stroke(); disc(X, -R * 0.9, R, R * 0.2); };
    if (i < 2) { g.fillStyle = i ? '#9b8d7b' : '#c07a47'; g.beginPath(); g.moveTo(-70, 0); g.bezierCurveTo(-72, -78, 12, -78, 10, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#2a1611'; g.beginPath(); g.moveTo(-48, 0); g.bezierCurveTo(-48, -40, -12, -40, -12, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#f08a2c'; for (const X of [-38, -30, -22]) { g.beginPath(); g.moveTo(X - 5, 0); g.quadraticCurveTo(X - 3, -12, X, -20); g.quadraticCurveTo(X + 5, -8, X + 5, 0); g.fill(); } if (i) { g.fillStyle = '#c94f3a'; poly(38, -46, 62, -46, 62, 0, 38, 0); g.fillStyle = '#f7ecd6'; disc(50, -22, 7, 9); } else { g.fillStyle = '#b5673c'; g.beginPath(); g.moveTo(42, 0); g.bezierCurveTo(22, -24, 34, -34, 44, -42); g.lineTo(60, -42); g.bezierCurveTo(70, -34, 82, -24, 62, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#d8901c'; disc(52, -43, 9, 2.6); } g.fillStyle = '#b87a3a'; disc(92, -6, 14, 6); }
    else if (i < 4) { bowl(-22, 42, i === 2 ? '#b98a5a' : '#d2794a'); g.fillStyle = '#fffdf2'; disc(-22, -40, 34, 9); g.strokeStyle = INK; for (const k of [-6, -3, 0, 3, 6]) { if (i === 2) line(g, -10 + k * 0.6, -42, 26 + k, -86); else { g.beginPath(); g.ellipse(2, -52, Math.abs(k) * 1.6 + 1, 17, 0.6, 0, 7); g.stroke(); } } if (i === 3) { g.lineWidth = 3; line(g, 11, -66, 30, -94); g.lineWidth = 1.3; } g.fillStyle = '#e8b98c'; disc(54, -8, 8, 10); disc(72, -7, 8, 9); g.fillStyle = '#f2a516'; if (i === 3) { g.fillStyle = '#ffffff'; poly(48, -20, 62, -58, 76, -20); } }
    else if (i === 4) { g.fillStyle = '#ffffff'; poly(-66, 0, -66, -26, 26, -26, 26, 0); poly(-48, -26, -48, -48, 8, -48, 8, -26); for (let k = -62; k < 26; k += 9) disc(k, -26, 4); for (let k = -44; k < 8; k += 9) disc(k, -48, 3.6); g.fillStyle = '#e9d6b2'; poly(42, -84, 82, -72, 34, -40, 30, -44); g.fillStyle = '#b9bcc0'; poly(34, -40, 30, -44, 20, -34, 23, -32); }
    else if (i === 5) { bowl(-8, 30, '#d5d8da'); g.fillStyle = '#e9e2cd'; poly(-62, 0, 40, 0, 40, -6, -62, -6); poly(-62, -6, -62, -72, -44, -78, 14, -78, 22, -70, 18, -56, -40, -54, -44, -6); g.fillStyle = '#b9bcc0'; for (const k of [4, 8, 11]) { g.beginPath(); g.ellipse(-6, -40, k, 15, 0, 0, 7); g.stroke(); } g.fillStyle = '#c91f2c'; disc(-54, -40, 3); g.fillStyle = '#f7ecd6'; poly(56, 0, 56, -40, 92, -40, 92, 0); disc(74, -20, 9); }
    else if (i === 6) { const cs = ['#f4b8bf', '#ffffff', '#bfe0e6']; [[56, 26], [40, 24], [24, 22]].reduce((Y, [R, H], k) => { g.fillStyle = cs[k]; poly(-R, Y, -R, Y - H, R, Y - H, R, Y); for (let a = -R + 6; a < R; a += 12) { g.beginPath(); g.arc(a, Y - H + 2, 6, 0, Math.PI); g.stroke(); } return Y - H; }, 0); g.fillStyle = '#e0457b'; disc(-6, -78, 8, 5); disc(8, -78, 8, 5); }
    else { const m = g.createLinearGradient(-50, -50, 50, 0); m.addColorStop(0, '#2b2a68'); m.addColorStop(0.45, '#c23d8c'); m.addColorStop(0.7, '#4c7fd0'); m.addColorStop(1, '#1f1c4a'); g.fillStyle = m; g.beginPath(); g.moveTo(-54, 0); g.lineTo(-54, -34); g.quadraticCurveTo(-52, -48, 0, -48); g.quadraticCurveTo(52, -48, 54, -34); g.lineTo(54, 0); g.closePath(); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-18, -40, 22, 4, -0.08, 0, 7); g.fill(); g.fillStyle = '#d5d8da'; poly(74, -30, 98, -40, 100, -34, 80, -22); line(g, 74, -28, 64, -24); }
  }
  g.restore(); frame(g, x, y, w, h);
}
