import { ERAS } from '../data/catalog.js';
// Submenus da área (abertos por ctx.menu, da base) e os ícones desenhados num quadro de 64 x 64.
const INK = '#4a2f22', TAU = Math.PI * 2;
const pic = f => (c, size = 64) => { c.save(); c.scale(size / 64, size / 64); c.lineWidth = 3; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; f(c); c.restore(); };
const fs = (c, fill, p) => { c.beginPath(); p(c); c.fillStyle = fill; c.fill(); c.stroke(); }, line = (c, ...p) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }, disc = (c, x, y, r, fill) => fs(c, fill, q => q.arc(x, y, r, 0, TAU));
const jar = (c, fill, lid = '#b98a55') => { fs(c, fill, q => q.roundRect(15, 20, 34, 36, 7)); fs(c, lid, q => q.roundRect(18, 10, 28, 10, 3)); };
const heart = (c, x, y, k) => { c.moveTo(x, y + 18 * k); c.bezierCurveTo(x - 34 * k, y - 4 * k, x - 16 * k, y - 26 * k, x, y - 10 * k); c.bezierCurveTo(x + 16 * k, y - 26 * k, x + 34 * k, y - 4 * k, x, y + 18 * k); };
const gauge = (c, v, col) => { c.lineWidth = 7; c.strokeStyle = '#d9c8ad'; c.beginPath(); c.arc(32, 38, 21, Math.PI, TAU); c.stroke(); if (v > 0) { c.strokeStyle = col; c.beginPath(); c.arc(32, 38, 21, Math.PI, Math.PI * (1 + v)); c.stroke(); } c.strokeStyle = INK; c.lineWidth = 4; line(c, [32, 38], [32 - Math.cos(v * Math.PI) * 15, 38 - Math.sin(v * Math.PI) * 15]); disc(c, 32, 38, 3, INK); };
const power = c => { c.lineWidth = 5; c.beginPath(); c.arc(32, 34, 18, -0.9, Math.PI + 0.9); c.stroke(); line(c, [32, 10], [32, 30]); };
const flameP = (c, x, y, k, col) => fs(c, col, q => { q.moveTo(x, y - 24 * k); q.bezierCurveTo(x + 22 * k, y - 4 * k, x + 16 * k, y + 20 * k, x, y + 20 * k); q.bezierCurveTo(x - 16 * k, y + 20 * k, x - 20 * k, y, x - 7 * k, y - 8 * k); q.bezierCurveTo(x - 4 * k, y - 4 * k, x, y - 14 * k, x, y - 24 * k); });
const PAN = {
  round: P => c => { const w = 10 + P.r * 14; fs(c, '#c9cbce', q => { q.moveTo(32 - w, 24); q.lineTo(32 - w, 44); q.ellipse(32, 44, w, 8, 0, Math.PI, 0, true); q.lineTo(32 + w, 24); }); fs(c, '#eceded', q => q.ellipse(32, 24, w, 8, 0, 0, TAU)); },
  square: () => c => { fs(c, '#c9cbce', q => q.roundRect(9, 11, 46, 42, 5)); fs(c, '#eceded', q => q.roundRect(16, 18, 32, 28, 3)); },
  heart: () => c => { fs(c, '#c9cbce', q => heart(q, 32, 34, 1.22)); fs(c, '#eceded', q => heart(q, 32, 33, 0.88)); },
  ring: () => c => { disc(c, 32, 32, 24, '#c9cbce'); disc(c, 32, 32, 18, '#eceded'); disc(c, 32, 32, 7, '#b4b7bb'); },
  dome: () => c => { fs(c, '#d9788a', q => { q.moveTo(8, 24); q.bezierCurveTo(10, 60, 54, 60, 56, 24); q.closePath(); }); fs(c, '#efb0ba', q => q.ellipse(32, 24, 24, 7, 0, 0, TAU)); }
};
export const ICON = {
  pan: P => pic(PAN[P.shape](P)),
  flame: v => pic(c => { if (!v) return power(c); flameP(c, 32, 36, 0.62 + v * 0.45, '#f08a2c'); flameP(c, 32, 44, 0.3 + v * 0.2, '#ffd36a'); }),
  speed: v => pic(c => v ? gauge(c, v, '#e0708a') : power(c)),
  heat: (T, max) => pic(c => { if (!T) return power(c); const v = T / max; gauge(c, v, v < 0.62 ? '#eeb04a' : v < 0.76 ? '#e8822e' : '#cf3f22'); }),
  time: f => pic(c => { disc(c, 32, 33, 23, '#fbf4e4'); c.beginPath(); c.moveTo(32, 33); c.arc(32, 33, 19, -Math.PI / 2, -Math.PI / 2 + TAU * f); c.closePath(); c.fillStyle = '#e9a04a'; c.fill(); line(c, [32, 33], [32, 16]); }),
  bin: pic(c => { fs(c, '#d98a7a', q => q.roundRect(18, 22, 28, 32, 5)); line(c, [13, 20], [51, 20]); line(c, [27, 14], [37, 14]); for (const x of [26, 32, 38]) line(c, [x, 28], [x, 47]); }),
  undo: pic(c => { c.beginPath(); c.arc(33, 35, 15, -2.4, 2.2); c.stroke(); line(c, [22, 14], [21, 26]); line(c, [21, 26], [33, 26]); }),
  ok: pic(c => { c.beginPath(); c.arc(32, 32, 19, 0, TAU); c.stroke(); line(c, [23, 33], [30, 40]); line(c, [30, 40], [42, 25]); }),
  spoon: pic(c => { line(c, [46, 10], [27, 40]); fs(c, '#c08a55', q => q.ellipse(22, 47, 8, 12, 0.6, 0, TAU)); }),
  twigwhisk: pic(c => { for (let i = -3; i <= 3; i++) line(c, [40, 22], [18 + i * 3, 52 + i * 2.5]); c.lineWidth = 8; c.strokeStyle = '#a9743f'; line(c, [40, 22], [50, 9]); }),
  wirewhisk: pic(c => { c.lineWidth = 2.5; for (const w of [4, 11, 18]) { c.beginPath(); c.ellipse(24, 42, w * 0.8, 17, 0.6, 0, TAU); c.stroke(); } c.lineWidth = 7; line(c, [37, 25], [50, 8]); }),
  rotarywhisk: pic(c => { for (const x of [23, 41]) { c.beginPath(); c.ellipse(x, 46, 7, 12, 0, 0, TAU); c.stroke(); } disc(c, 32, 25, 9, '#c9463a'); line(c, [32, 16], [32, 5]); line(c, [39, 25], [50, 19]); }),
  spatula: pic(c => { c.lineWidth = 6; c.strokeStyle = '#a9743f'; line(c, [44, 8], [30, 32]); c.lineWidth = 3; c.strokeStyle = INK; c.translate(24, 43); c.rotate(0.52); fs(c, '#e88fa2', q => q.roundRect(-9, -14, 18, 27, 6)); }),
  sieve: pic(c => { fs(c, '#eceded', q => q.arc(26, 34, 19, 0, TAU)); c.lineWidth = 1.5; for (let i = -12; i <= 12; i += 6) { line(c, [26 + i, 20], [26 + i, 48]); line(c, [12, 34 + i], [40, 34 + i]); } c.lineWidth = 6; line(c, [44, 28], [58, 22]); }),
  recipe: pic(c => { fs(c, '#fbf4e4', q => q.roundRect(13, 8, 38, 48, 4)); c.lineWidth = 2.5; for (const y of [20, 30, 40]) line(c, [21, y], [43, y]); fs(c, '#e88fa2', q => heart(q, 43, 48, 0.42)); }),
  all: pic(c => { for (const [x, y, k] of [[10, 12, '#f4ead6'], [34, 12, '#d8901c'], [10, 35, '#7a4425'], [34, 35, '#c91f2c']]) fs(c, k, q => q.roundRect(x, y, 20, 18, 4)); }),
  dry: pic(c => jar(c, '#f7efdd')), sweet: pic(c => { jar(c, '#e09a2a'); }),
  dairy: pic(c => { fs(c, '#ffffff', q => { q.moveTo(24, 8); q.lineTo(36, 8); q.lineTo(36, 20); q.lineTo(43, 29); q.lineTo(43, 56); q.lineTo(17, 56); q.lineTo(17, 29); q.lineTo(24, 20); q.closePath(); }); fs(c, '#e8bd96', q => q.ellipse(47, 47, 8, 10, 0, 0, TAU)); }),
  choc: pic(c => { fs(c, '#5a2f1c', q => q.roundRect(12, 12, 40, 40, 4)); c.strokeStyle = '#8a5236'; for (const k of [25, 39]) { line(c, [k, 14], [k, 50]); line(c, [14, k], [50, k]); } }),
  fruit: pic(c => { fs(c, '#d4212c', q => { q.moveTo(32, 56); q.bezierCurveTo(8, 42, 10, 18, 32, 20); q.bezierCurveTo(54, 18, 56, 42, 32, 56); }); fs(c, '#5d8a3a', q => { q.moveTo(20, 18); q.lineTo(32, 24); q.lineTo(44, 18); q.lineTo(32, 10); q.closePath(); }); c.fillStyle = '#ffe39a'; for (const [x, y] of [[24, 32], [36, 31], [30, 42], [42, 38]]) c.fillRect(x, y, 3, 3); }),
  aroma: pic(c => { fs(c, '#6b4a34', q => q.roundRect(20, 26, 24, 30, 5)); fs(c, '#c09867', q => q.roundRect(26, 12, 12, 14, 3)); fs(c, '#fbf4e4', q => q.roundRect(24, 34, 16, 13, 2)); })
};
// grupos de ingredientes, para não procurar entre 40 potes
const G = { dry: ['flour', 'cakeflour', 'almondflour', 'semolina', 'cornstarch', 'baking', 'soda', 'yeast', 'tartar', 'gelatin', 'gumtex'], sweet: ['sugar', 'icingsugar', 'brownsugar', 'honey', 'glucose', 'condensed'], dairy: ['eggs', 'eggwhites', 'yolks', 'butter', 'milk', 'buttermilk', 'cream', 'creamcheese', 'oil', 'water'], choc: ['cocoa', 'darkchoc', 'milkchoc', 'whitechoc'], fruit: ['strawberry', 'raspberry', 'cherry', 'lemon', 'passion', 'carrot', 'coconut', 'walnuts', 'driedfruit'], aroma: ['vanilla', 'cinnamon', 'rosewater', 'salt', 'colorgel'] };
export const GROUPS = Object.keys(G), inGroup = (id, k) => !G[k] || G[k].includes(id);
// motivo de um item trancado: a época em que ele aparece
export const lockedHint = (L, def) => L.ctx.t('left.m.locked', { e: L.ctx.nm(ERAS[def.era]) });
export function openMenu(L, { at, title, items, onPick }) {
  const { ctx } = L; if (!ctx.menu?.open || items.length < 2) return false; return ctx.menu.open({ at, title: ctx.t(title), items, onPick }) !== false;
}
// confirmação de quem joga algo fora: um segundo submenu, com a saída segura primeiro
export const ask = (L, at, yes) => openMenu(L, { at, title: 'left.m.sure', items: [{ id: 'no', label: L.ctx.t('left.m.keep'), icon: ICON.ok }, { id: 'yes', label: L.ctx.t('left.m.scrap'), icon: ICON.bin }], onPick(k) { if (k === 'yes') yes(); } });
