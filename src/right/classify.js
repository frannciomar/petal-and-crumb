// Lê a peça montada e diz o que ela é, o tamanho e a nota.
import { cut, clamp, decM, encM, box, outline } from './shapes.js';
import { length, volume } from './paste.js';
// o cordão está de pé? (eixo da espinha, já girado, perto da vertical)
const upright = p => { const a = p.p[0], b = p.p[p.p.length - 1], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, m = p.m ? decM(p.m) : null, [x, y, z, w] = m ? m.slice(3) : [0, 0, 0, 1]; return Math.abs(2 * (x * y + w * z) * d[0] + (1 - 2 * (x * x + z * z)) * d[1] + 2 * (y * z - w * x) * d[2]) / l > 0.8; };
export function classify(parts) {
  const n = {}, S = parts.filter(p => p.k === 's'), T = parts.filter(p => p.k === 't'), c = id => n[id] || 0; for (const p of S) { const id = p.c?.startsWith('L:') ? 'glyph' : p.c || 'free'; n[id] = (n[id] || 0) + 1; }
  const loops = S.filter(p => p.bo === 'l' || p.b && Math.abs(p.b[1]) > 1.9 && !cut(p.c).leaf).length, long = S.filter(p => { if (p.c === 'strip' || p.c === 'band') return true; if (p.c) return false; const b = box(outline(p).o); return Math.max(b.w, b.h) > 4 * Math.min(b.w, b.h); }).length;
  const pe = S.filter(p => p.pe || (p.c && cut(p.c).k === 'petal' && !cut(p.c).leaf && p.c !== 'wing')).length, cone = T.some(p => p.p.length > 1 && length(p) > p.r[0]), dark = T.some(p => { const x = parseInt(p.cl.slice(1), 16); return (x >> 16) < 130; }), frill = S.reduce((s, p) => s + (p.fr || 0), 0) / (S.length || 1);
  if (c('glyph')) return 'letters'; if (c('wing') >= 2) return 'butterfly'; if (loops >= 2) return 'bow'; if (c('lip') && pe >= 4) return 'orchid'; if (c('lily') >= 4) return 'lily'; if (c('tulip') >= 4) return 'tulip';
  if (c('four') + c('blossom') >= 8) return 'hydrangea'; if (c('sun')) return 'sunflower'; if (c('daisy') || c('daisyp') >= 5) return dark ? 'sunflower' : 'daisy';
  if (pe < 5 && c('rose') >= 2 && cone && S.length >= 5) return 'rose';   // pétalas cortadas na beirada da massa também contam
  if (pe >= 5) { if (c('heartp') >= 5 || (pe >= 14 && frill > 0.35)) return 'peony'; return cone || T.length || pe >= 8 ? 'rose' : 'blossom'; }
  if (c('blossom') + c('four')) return 'blossom'; if (c('plaque')) return 'plaque'; if (c('lace')) return 'lace'; if (long && long >= S.length - 1 && S.length <= 6 && !T.length) return 'ribbon';
  if (S.length && S.every(p => p.c && cut(p.c).leaf)) return T.length && T.some(p => volume(p) > 0.004) ? 'fruit' : 'leaf';
  if (!S.length && T.length && T.length <= 3) { const t = [...T].sort((a, b) => volume(b) - volume(a))[0]; if (t.p.length > 1 && length(t) > Math.max(...t.r) * 4.5 && upright(t) && T.every(p => p === t || Math.max(...p.r) < Math.max(...t.r) * 0.6)) return 'candle'; }     // cordão em pé, com ou sem pavio
  if (!S.length && T.every(p => p.p.length === 1 && p.r[0] < 0.1)) return 'pearl'; if (T.length === 1 && S.length <= 1 && (T[0].tx === 'peel' || T[0].y === 'marzipan')) return 'fruit'; if (T.length >= 3) return 'figure';
  return 'custom';
}
export function quality(parts) { if (!parts.length) return 0.5; const m = parts.reduce((s, p) => s + (p.q ?? 0.7), 0) / parts.length, detail = clamp((new Set(parts.map(p => p.tx).filter(Boolean)).size + (parts.some(p => p.pt || p.dt) ? 1 : 0)) / 2), n = clamp(Math.log2(parts.length + 1) / 3.6);
  // simetria: pétalas em volta do eixo sem buracos
  const a = parts.filter(p => p.pe).map(p => { const v = decM(p.m); return Math.atan2(v[2], v[0]); }).sort((x, y) => x - y); let sym = 0.75; if (a.length > 3) { let gap = a[0] + 6.283 - a[a.length - 1]; for (let i = 1; i < a.length; i++) gap = Math.max(gap, a[i] - a[i - 1]); sym = clamp(1.35 - gap / (6.283 / Math.min(a.length, 6)) * 0.35); }
  if (a.length > 3 && parts.some(p => p.ro)) sym = 1; return clamp(m * 0.62 + sym * 0.18 + n * 0.12 + detail * 0.08); }
export function mainColor(parts) { const w = {}; for (const p of parts) { if (p.c && cut(p.c).leaf) continue; w[p.cl] = (w[p.cl] || 0) + Math.cbrt(volume(p)) * (p.k === 's' ? 2 : 1); } return Object.entries(w).sort((a, b) => b[1] - a[1])[0]?.[0] || parts[0]?.cl || '#ffffff'; }
export const pack = parts => parts.map(p => { const q = { ...p }; if (q.m) q.m = encM(q.m); else delete q.m; for (const k in q) if (q[k] == null) delete q[k]; delete q.goal; return q; });
export const dims = b => Math.max(b.max.x - b.min.x, b.max.z - b.min.z, (b.max.y - b.min.y) * 0.6, 0.02);
