import { INGREDIENTS as I, BATTERS, CREAMS, PASTES } from '../data/catalog.js';
import { PROTO } from './protos.js';
// Química da cozinha, sem 3D. Uma mistura (mix) é JSON puro: gramas por ingrediente + estado físico.
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const AMB = 22;
export const COLD = { milk: 6, buttermilk: 6, cream: 5, eggs: 18, eggwhites: 12, yolks: 12, creamcheese: 10, butter: 19 };
export const newMix = () => ({ ing: {}, homog: 1, air: 0, foam: 0, over: 0, gluten: 0, lump: 0, T: AMB, maxT: AMB, ev: 0, melt: 1, car: 0, burn: 0, curd: 0, cook: 0, temper: 0, shell: 0 });
export const total = m => { let g = 0; for (const k in m.ing) g += m.ing[k]; return Math.max(0, g - m.ev); };
const FL = ['flour', 'cakeflour', 'semolina'], FATSOL = ['butter', 'darkchoc', 'milkchoc', 'whitechoc'], SOL = [...FATSOL, 'creamcheese'];
const sum = (m, l) => l.reduce((a, k) => a + (m.ing[k] || 0), 0);
export const flourOf = m => sum(m, FL), chocOf = m => sum(m, FATSOL.slice(1));
export function comp(m) { const o = { w: 0, f: 0, p: 0, s: 0, a: 0, g: 0, ml: 0 }; for (const k in m.ing) { const q = I[k], g = m.ing[k]; if (!q) continue; for (const c of ['w', 'f', 'p', 's', 'a']) o[c] += q[c] * g / 100; o.g += g; o.ml += g / (q.form === 'powder' || q.form === 'crystal' || q.form === 'grain' ? 1.45 : q.form === 'fruit' ? 1 : q.rho); } o.w = Math.max(0, o.w - m.ev); o.g = Math.max(0, o.g - m.ev); o.ml = Math.max(0, o.ml - m.ev); return o; }
// quanto a espuma pode crescer: claras 5x, ovo inteiro 2,6x, creme 1x, manteiga creme 0,5x
export function foamCap(m) { const G = total(m) || 1, i = m.ing; return ((i.eggwhites || 0) * 5 + (i.eggs || 0) * 4.2 + (i.yolks || 0) * 1.6 + (i.cream || 0) * 1.05 + ((i.butter || 0) + (i.creamcheese || 0)) * 0.85) / G; }
export const expand = m => 1 + clamp(m.air, 0, 1.1) * foamCap(m) * (1 - 0.5 * clamp(m.over));
export const volume = m => { const c = comp(m), dry = dryShare(m); return c.ml / 1000 * expand(m) * (1 + dry * (1 - m.homog) * 0.7); };       // litros = unidades cúbicas
const dryShare = m => { const G = total(m); if (!G) return 0; let d = 0; for (const k in m.ing) if (['powder', 'crystal', 'grain'].includes(I[k]?.form)) d += m.ing[k]; return d / G; };
export const isDry = m => dryShare(m) > 0.985 && m.maxT < 98;   // açúcar fundido já não é pó

// 0 água .. 1 firme
export function visc(m) {
  const c = comp(m); if (!c.g) return 0; const fatHard = SOL.reduce((a, k) => a + (m.ing[k] || 0) * (k === 'butter' ? clamp((30 - m.T) / 14) * 0.9 : k === 'creamcheese' ? 0.6 : 1) * (1 - m.melt * (k === 'butter' || k === 'creamcheese' ? 0 : clamp((m.T - 24) / 6))), 0) / c.g;
  const hot = clamp((m.T - 30) / 60), liq = c.w + c.f * 0.75 + c.s * (0.25 + 0.6 * hot), dry = c.a * 1.6 + c.p * 0.9 + c.s * 0.55 * (1 - hot) + sum(m, ['gumtex']) * 6 + sum(m, ['gelatin']) * (m.T < 28 ? 5 : 0.5);
  let v = smooth(0.12, 1.05, dry / (liq + 1) * 0.62); v = Math.max(v, fatHard * 1.1); if (m.cook > 0) v = Math.max(v, m.cook * 0.62 * (1 - hot * 0.25));
  const set = sum(m, ['strawberry', 'raspberry', 'cherry', 'passion', 'condensed']) / c.g; if (m.maxT > 90 && set > 0.2) v = Math.max(v, 0.62 * (1 - hot * 0.75));
  const cap = clamp(foamCap(m) / 1.6 + 1.3 * clamp(((m.ing.cream || 0) * 0.4 + (m.ing.butter || 0) + (m.ing.creamcheese || 0) * 0.6) / c.g)); v = Math.max(v, clamp(m.air) * 0.86 * cap); if (m.car > 0.02) v = Math.max(v, clamp(1 - (m.T - 35) / 100) * 0.8);
  return clamp(v, 0.02, 0.98);
}
const hex = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, TINT = { cocoa: 70, darkchoc: 16, milkchoc: 9, whitechoc: 1.2, colorgel: 260, water: 0.05, sugar: 0.35, icingsugar: 1.1, glucose: 0.2, vanilla: 0.3, eggs: 1.5, yolks: 2.6, eggwhites: 0.4, strawberry: 3.2, raspberry: 4, cherry: 3.5, passion: 3, honey: 1.8, cinnamon: 7, brownsugar: 1.7, carrot: 2, oil: 0.7, rosewater: 0.1, salt: 0, soda: 0, baking: 0, tartar: 0, gelatin: 0.2, gumtex: 0.4, butter: 1.1, lemon: 0.25, flour: 1.2 };
const YOLK = hex('#f3c765'), COL = {}; for (const k in I) COL[k] = k === 'eggs' ? YOLK : hex(I[k].color);
export const colorOf = id => COL[id] || [240, 230, 210];
// cor da mistura homogênea, 0..255
export function color(m, out = []) {
  let r = 0, g = 0, b = 0, n = 0; for (const k in m.ing) { const w = m.ing[k] * (TINT[k] ?? 1), c = k === 'colorgel' && m.tint ? hex(m.tint) : COL[k]; if (!c) continue; r += c[0] * w; g += c[1] * w; b += c[2] * w; n += w; }
  if (!n) { out[0] = 228; out[1] = 238; out[2] = 240; return out; } r /= n; g /= n; b /= n;
  const air = clamp(m.air) * clamp(foamCap(m)) * 0.55; r = lerp(r, 255, air); g = lerp(g, 251, air); b = lerp(b, 238, air);
  if (m.car > 0) { const k = clamp(m.car * 4) * clamp((m.ing.sugar || 0) + (m.ing.brownsugar || 0) + (m.ing.honey || 0) + (m.ing.condensed || 0) ? 1 : 0), dairy = clamp(((m.ing.cream || 0) + (m.ing.butter || 0) + (m.ing.condensed || 0) + (m.ing.milk || 0)) / (total(m) || 1) * 2), q = clamp(m.car), t = q < 0.35 ? [lerp(250, 226, q / 0.35), lerp(232, 150, q / 0.35), lerp(170, 40, q / 0.35)] : q < 0.75 ? [lerp(226, 140, (q - 0.35) / 0.4), lerp(150, 58, (q - 0.35) / 0.4), lerp(40, 10, (q - 0.35) / 0.4)] : [lerp(140, 26, (q - 0.75) * 4), lerp(58, 14, (q - 0.75) * 4), lerp(10, 8, (q - 0.75) * 4)]; r = lerp(r, lerp(t[0], 205, dairy * 0.45), k); g = lerp(g, lerp(t[1], 140, dairy * 0.45), k); b = lerp(b, lerp(t[2], 75, dairy * 0.45), k); }
  const z = 1 - clamp(m.burn) * 0.75; out[0] = r * z; out[1] = g * z; out[2] = b * z; return out;
}
export const toHex = c => '#' + [0, 1, 2].map(i => Math.round(clamp(c[i], 0, 255)).toString(16).padStart(2, '0')).join('');

export function addIng(m, id, g, { sifted = false, T } = {}) {
  const q = I[id]; if (!q || !(g > 0)) return; const G = total(m), t = T ?? COLD[id] ?? AMB, k = g / (G + g); if (!G) { Object.assign(m, newMix(), { ing: m.ing, tint: m.tint }); m.T = t; m.maxT = t; }
  const fatInWhites = (m.ing.eggwhites || 0) > G * 0.3 && m.air < 0.55 && (q.f > 20);
  if (SOL.includes(id)) { const s = sum(m, SOL); m.melt = clamp((m.melt * s + (T > q.melt ? g : 0)) / (s + g)); }
  m.ing[id] = (m.ing[id] || 0) + g; m.T = lerp(m.T, t, k); m.homog = G ? clamp(m.homog * (1 - k * 0.9), 0, 1) : ['liquid', 'syrup'].includes(q.form) ? 1 : 0.35;
  if (q.form === 'powder') m.lump = clamp(m.lump + k * (sifted ? 0.05 : 0.7)); if (q.form === 'liquid' || q.form === 'syrup') m.air *= 1 - k * 0.45;
  if (fatInWhites && m.maxT < 56) m.fatal = 1; m.foam = Math.max(m.foam, m.air); m.done = null;
}
// retira g gramas, devolvendo uma porção com o mesmo estado
export function split(m, g) { const G = total(m), k = clamp(g / (G || 1)), o = { ...structuredClone(m), ing: {} }; for (const i in m.ing) { o.ing[i] = m.ing[i] * k; m.ing[i] -= o.ing[i]; if (m.ing[i] < 0.02) delete m.ing[i]; } o.ev = m.ev * k; m.ev -= o.ev; if (total(m) < 0.5) Object.assign(m, newMix(), { ing: {} }); return o; }
export function join(m, o) {
  const A = total(m), B = total(o); if (!B) return; if (!A) { const keep = m.ing; Object.assign(m, structuredClone(o)); void keep; return; } const k = B / (A + B), same = Math.abs(m.homog - o.homog) < 0.05 && m.pid && m.pid === o.pid, a0 = m.air * foamCap(m) * A + o.air * foamCap(o) * B;
  for (const i in o.ing) m.ing[i] = (m.ing[i] || 0) + o.ing[i]; for (const p of ['T', 'gluten', 'lump', 'melt', 'over', 'curd', 'burn', 'car', 'cook', 'temper', 'shell']) m[p] = lerp(m[p], o[p], k); m.ev += o.ev; m.maxT = Math.max(m.maxT, o.maxT); m.foam = Math.max(m.foam, o.foam);
  if (!same) { m.homog = clamp(m.homog * (1 - k) + (m.homog > 0.9 && k < 0.05 ? k : 0)); m.done = null; } m.pid = o.pid || m.pid; const f = foamCap(m) * (A + B); m.air = f ? clamp(a0 / f * (1 - 0.012 * k), 0, 1.15) : 0; if (o.tint) m.tint = o.tint;
}
// mexer. kind: 'whisk' | 'fold' | 'mixer'; pw 0..1,5 (força e velocidade). Só chamar com o utensílio em movimento.
export function agitate(m, dt, pw, kind) {
  const G = total(m); if (G < 3) return; const v = visc(m), fl = flourOf(m), fShare = fl / G, wet = comp(m).w > 3 || (m.ing.oil || 0) > 3;
  const size = clamp(600 / (G + 200), 0.45, 1.6), rate = (kind === 'fold' ? 0.5 : kind === 'mixer' ? 0.42 : 0.42) * pw * size * (1 - v * 0.35); if (isDry(m)) { m.homog = Math.min(1, m.homog + rate * dt); m.lump *= Math.exp(-dt * 0.1 * pw); return; }
  const top = 1 - 0.8 * chocOf(m) / G * (1 - m.melt); if (m.homog < top) m.homog = Math.min(top, m.homog + rate * dt * (1.25 - m.homog)); m.lump *= Math.exp(-dt * (kind === 'fold' ? 0.12 : 0.34) * pw);
  if (fl && wet) m.gluten = clamp(m.gluten + dt * pw * (kind === 'fold' ? 0.0045 : 0.016) * (0.4 + fShare * 1.8) * m.homog * (1 - (comp(m).f / G) * 0.9));
  // espuma: só cresce sem farinha pesada; gordura mata clara; creme quente não monta
  const cap = foamCap(m); if (kind !== 'fold' && cap > 0.12) {
    let k = 0.045 * pw; if (m.ing.cream > G * 0.4) k *= clamp((24 - m.T) / 14, 0.05, 1.15); if (m.fatal) k *= 0.12; if ((m.ing.butter || 0) + (m.ing.creamcheese || 0) > G * 0.25) k *= m.T > 29 ? 0.1 : m.T < 14 ? 0.4 : 1;
    if (chocOf(m) > G * 0.25) k *= 0.35; if (m.ing.tartar) k *= 1.12; if (fShare > 0.04) k = cap > 1 ? -0.028 * pw : k * 0.15; else if (m.T > 72) k = 0; k *= clamp(500 / (G + 120), 0.55, 1.5);
    if (k > 0) { m.air += k * dt * (m.air < 1 ? 1 : 0.35); if (m.air > 1.06) m.over = clamp(m.over + dt * pw * 0.05); m.air = Math.min(1.12, m.air); m.foam = Math.max(m.foam, m.air); } else m.air = Math.max(0, m.air + k * dt);
  } else if (kind === 'fold') m.air = Math.max(0, m.air - 0.0025 * pw * dt);
  if (chocOf(m) > G * 0.8) { if (m.temper === 1 && m.T < 29 && m.T > 25) m.temper = 2; }
}
export const boilAt = m => { const c = comp(m), x = c.s / (c.s + c.w + 0.01); return 100 + (x < 0.6 ? x * 6 : x < 0.8 ? 3.6 + (x - 0.6) * 42 : x < 0.9 ? 12 + (x - 0.8) * 120 : x < 0.97 ? 24 + (x - 0.9) * 340 : 48 + (x - 0.97) * 700); };
// calor: P em watts; amb = temperatura à volta. Devolve true se ferve. (tempo acelerado 2x em relação à panela real)
export function heat(m, dt, P, { stir = 0, amb = AMB, cool = 1 } = {}) {
  const c = comp(m); if (c.g < 1) return false; const C = 4.18 * c.w + 1.6 * (c.s + c.a + c.p) + 2 * c.f + 60, bp = boilAt(m); let boil = false; dt *= 2;
  m.T += (amb - m.T) * dt * (0.0016 + stir * 0.006) * cool * clamp(500 / (c.g + 80), 0.5, 2);
  if (P > 0) { let dT = P * dt / C * (c.s > c.g * 0.45 && m.T > 150 ? 0.4 : 1); if (c.w > 0.6 && m.T + dT > bp) { const over = (m.T + dT - bp) * C; if (m.T < bp) m.T = bp; else m.T += (bp - m.T) * 0.3; m.ev += Math.min(c.w, over / 2260 * 1.4); boil = P > 60; } else m.T += dT; }
  if (m.T > 50 && c.w > 0.5) m.homog = Math.min(1, m.homog + dt * (boil ? 0.09 : 0.03) * (1.02 - m.homog));
  const mk = SOL.reduce((a, k) => m.ing[k] ? Math.max(a, I[k].melt || 34) : a, 0); if (mk) m.melt = clamp(m.melt + (m.T - mk) * dt * (m.T > mk ? 0.0042 * (1 + stir * 2) : 0));
  m.maxT = Math.max(m.maxT, m.T); const sug = c.s / c.g;
  if (m.T > 150 && sug > 0.3) m.car = Math.min(1.25, m.car + Math.exp((m.T - 170) / 14) * dt * 0.011); if ((m.ing.condensed || 0) > c.g * 0.6 && m.T > 90) m.car = Math.min(0.55, m.car + dt * 0.0022);
  if (chocOf(m) > c.g * 0.3) { if (m.T > 60) m.burn = clamp(m.burn + (m.T - 60) * dt * 0.0012); if (m.T > 44 && m.melt > 0.9 && m.temper < 1) m.temper = 1; else if (m.temper === 2 && m.T > 33.5) m.temper = 1; }
  if (m.car > 0.95) m.burn = clamp(m.burn + dt * 0.02); if (c.w < 0.6 && m.T > 205) m.burn = clamp(m.burn + dt * 0.03);
  if (P > 0 && m.T > 88 && stir < 0.05 && ((m.ing.milk || 0) + (m.ing.condensed || 0) + (m.ing.yolks || 0)) > c.g * 0.3) m.burn = clamp(m.burn + dt * 0.004);
  const egg = (m.ing.eggs || 0) + (m.ing.yolks || 0) + (m.ing.eggwhites || 0); if (m.T > 72 && ((m.ing.cornstarch || 0) + (m.ing.flour || 0) > 0 || egg)) m.cook = clamp(m.cook + dt * 0.03);
  if (egg && m.T > 85 && !(m.ing.cornstarch || m.ing.flour)) m.curd = clamp(m.curd + dt * 0.03 * (1 - stir * 0.5)); if (egg && m.T > 72 && !m.ing.milk && !m.ing.cornstarch && (m.ing.eggwhites || 0) > c.g * 0.3) m.curd = clamp(m.curd + dt * 0.02);
  return boil;
}
export const CARAMEL = [[106, 'thread'], [113, 'soft'], [120, 'firm'], [130, 'hard'], [148, 'crack'], [162, 'amber'], [178, 'dark'], [196, 'burnt']];
export function caramelStage(m) { const c = comp(m); if (c.s < c.g * 0.55 || m.maxT < 104) return null; if (m.car > 0.95) return 'burnt'; if (m.car > 0.72) return 'dark'; if (m.car > 0.22) return 'amber'; let s = null; for (const [T, n] of CARAMEL) if (T < 160 && m.T >= T) s = n; return s; }

// ---------- reconhecimento
const GROUP = { cakeflour: ['flour', 1], semolina: ['flour', 1], brownsugar: ['sugar', 1], milkchoc: ['choc', 1.4], whitechoc: ['choc', 1.4], darkchoc: ['choc', 1.4], buttermilk: ['milk', 1], cocoa: ['cocoa', 4], baking: ['leav', 8], soda: ['leav', 14], gelatin: ['gel', 10], gumtex: ['gum', 14], raspberry: ['fruit', 1], strawberry: ['fruit', 1], cherry: ['fruit', 1], passion: ['fruit', 1], salt: ['salt', 0], vanilla: ['aroma', 0], cinnamon: ['aroma', 0], rosewater: ['water', 0.5], colorgel: ['color', 0], lemon: ['acid', 0.4], tartar: ['acid', 1], almondflour: ['nut', 1.2], walnuts: ['nut', 0.5] };
const vec = ing => { const v = {}; let n = 0; const put = (k, g) => { v[k] = (v[k] || 0) + g; n += g; }; for (const i in ing) { const g = ing[i]; if (i === 'eggs') { put('white', g * 0.64); put('yolk', g * 0.36); } else if (i === 'eggwhites') put('white', g); else if (i === 'yolks') put('yolk', g); else { const [k, w] = GROUP[i] || [i, 1]; if (w) put(k, g * w); } } for (const k in v) v[k] /= n || 1; return v; };
const near = (a, b) => { let s = 0; for (const k in a) if (b[k]) s += Math.sqrt(a[k] * b[k]); return s; };
const VEC = {}; for (const k in PROTO) VEC[k] = vec(PROTO[k].ing);
export const ingMap = l => Array.isArray(l) ? l.reduce((o, [i, g]) => { o[i] = (o[i] || 0) + g; return o; }, {}) : l || {};
const DEF = { layer: BATTERS, cream: CREAMS, paste: PASTES };
// parts: partes da receita ativa (têm prioridade). Devolve { kind, type, sim, part? }
export function identify(m, parts = [], has = () => true) {
  if (total(m) < 10) return null; const v = vec(m.ing); let best = null; const G = total(m);
  for (const p of parts) if (p.ing) { const want = ingMap(p.ing), T = Object.values(want).reduce((a, b) => a + b, 0), s = near(v, vec(want)); let full = 1; const k = (G + m.ev) / T; for (const i in want) full = Math.min(full, ((m.ing[i] || 0) + 0.01) / (want[i] * Math.min(1, k))); const sim = s + 0.06; if (!best || sim > best.sim) best = { kind: p.kind, type: p.type, sim, s, part: p, full }; }
  if (best && best.s > 0.8) return { ...best, sim: Math.min(1, best.s) };
  best = null; for (const k in PROTO) { const q = PROTO[k], c = DEF[q.kind][k]; if (!has(q.kind, k, c)) continue; let s = near(v, VEC[k]); if (k === 'redvelvet' && !m.ing.colorgel) s -= 0.06; if (k === 'chocolate' && m.ing.colorgel) s -= 0.03; if (k === 'mousse' && m.air < 0.2) s -= 0.12; if (!best || s > best.sim) best = { kind: q.kind, type: k, sim: s, full: 1 }; }
  return best;
}
const inBand = (x, [a, b]) => x < a ? clamp(1 - (a - x) * 2.2) : x > b ? clamp(1 - (x - b) * 3.5) : 1;
// o que falta para ficar pronto (chave de aviso) e a nota
export function assess(m, id) {
  if (!id) return null; const P = PROTO[id.type], sim = id.s ?? id.sim, comps = clamp((sim - 0.72) / 0.24), miss = [];
  if (sim < 0.8 || id.full < 0.55) miss.push('ing'); if (m.homog < 0.93) miss.push('mix');
  let air = 1, T = 1; if (id.kind === 'layer') { const B = BATTERS[id.type]; air = B.air === 'egg' ? clamp(m.foam / 0.9) : B.air === 'cream' ? clamp(0.3 + m.foam / 0.7) : 1; }
  else if (P.air) { air = inBand(m.air, P.air); if (m.air < P.air[0]) miss.push('air'); }
  if (P.T) { if (m.maxT < P.T - 1) miss.push('heat'); else if (P.over && m.maxT > P.over) T = clamp(1 - (m.maxT - P.over) / 25, 0.3, 1); } if (P.melt && m.melt < P.melt) miss.push('melt'); if (P.car) { if (m.car < P.car[0] * 0.6) miss.push('heat'); T = inBand(m.car, P.car); }
  const bad = clamp(m.burn * 1.2 + m.curd + m.over * 0.7 + m.lump * 0.5 + (m.shell || 0)); const q = clamp((comps * 0.4 + air * 0.35 + T * 0.25) * (1 - bad * 0.8)); return { ready: !miss.length, miss, q, comps, air };
}

// ---------- massa crua -> o que o forno vai ver
export function prep(m, type) {
  const c = comp(m), G = c.g || 1, B = BATTERS[type] || BATTERS.genoise, fl = flourOf(m), acid = ['lemon', 'buttermilk', 'honey', 'brownsugar', 'cocoa', 'tartar'].some(k => m.ing[k] > 0.5);
  const base = Math.max(1, fl + (m.ing.almondflour || 0) * 0.6), leav = ((m.ing.baking || 0) + (m.ing.soda || 0) * (acid ? 3 : 1)) / base, ferm = (m.ing.yeast || 0) / base;
  const foam = clamp(m.air) * foamCap(m) * (1 - clamp(m.over) * 0.6), gas = foam * 0.95 + Math.min(leav, 0.075) / 0.05 * 0.85 + Math.min(1, ferm / 0.3) * 0.75 + clamp(m.foam) * clamp((m.ing.butter || 0) / G * 3) * 0.55 + 0.32;
  const eggP = ((m.ing.eggs || 0) * 0.13 + (m.ing.eggwhites || 0) * 0.11 + (m.ing.yolks || 0) * 0.16), hold = clamp(((eggP + fl * 0.085 + c.a * 0.13) / (c.s * 0.1 + c.f * 0.13 + c.w * 0.035 + 1) - 0.25) / 0.7);
  const tough = clamp((m.gluten - 0.28) / 0.5), rise = clamp((1 - Math.exp(-1.45 * gas)) * (0.15 + 0.85 * hold) * (1 - tough * 0.4) * (1 - clamp((leav - 0.075) * 9) * 0.5) * (0.55 + 0.45 * m.homog));
  const sugar = c.s / G, alk = (m.ing.soda || 0) > 0.5 ? 0.12 : 0;
  return { type, g: G, rise, hold, tough, moist0: clamp(((c.w + c.f * 1.1) / G - 0.22) / 0.42), brownK: clamp(0.55 + sugar * 1.3 + (c.p / G) * 1.6 + alk, 0.5, 1.5) / 1.07, lump: m.lump, homog: m.homog, color: toHex(color({ ...m, air: m.air * 0.5 })), over: clamp((leav - 0.075) * 9), ml: c.ml * (1 + foam * 0.9), T: m.T, shell: m.shell || 0, cocoa: (m.ing.cocoa || 0) / G };
}
export const areaOf = pan => { const r = pan.r; return pan.shape === 'square' ? 4 * r * r * 0.97 : pan.shape === 'heart' ? 2.55 * r * r : pan.shape === 'ring' ? Math.PI * r * r * 0.9 : pan.shape === 'dome' ? Math.PI * r * r * 0.72 : Math.PI * r * r; };
export const rawH = (b, pan) => b.ml / 1000 / areaOf(pan);
export const bakedH = (b, pan, rise = b.rise) => clamp(b.g / 1000 / lerp(0.82, 0.23, Math.pow(clamp(rise), 0.85)) / areaOf(pan), 0.06, pan.h * 1.35);
export const newBake = (b, pan) => ({ Tc: b.T, brown: 0, loss: 0, up: 0, fall: 0, t: 0, dome: 0, hot: 0, over: 0 });
// um passo de forno. T = ar à volta do bolo; nominal = { T, min } da receita ou do catálogo
export function bakeStep(s, b, pan, T, dt, nominal, { open = false, conv = 1 } = {}) {
  const min = Math.max(4, nominal.min), h = rawH(b, pan), size = clamp(0.72 + 0.28 * h / 0.2, 0.6, 2.2) * (1 + (pan.r - 1) * 0.22) * (pan.shape === 'ring' ? 0.85 : 1), tau = min * 60 / Math.log((nominal.T - AMB) / (nominal.T - 97)) * size / conv;
  s.t += dt; const dT = (T - s.Tc) * dt / tau; s.Tc = Math.min(Math.max(s.Tc, 99.5), s.Tc + dT * (s.Tc > 99 && dT > 0 ? 0 : 1)); if (T < s.Tc) s.Tc = Math.max(T, s.Tc);
  // o gás expande enquanto a massa ainda é mole; amido e ovo firmam perto de 80 °C
  const goal = b.rise * smooth(28, 78, s.Tc); if (s.Tc < 86) { s.up = Math.max(s.up, 0); s.up += (goal - s.up) * Math.min(1, dt / 25); if (open && s.Tc > 45) s.fall = clamp(s.fall + dt * 0.012, 0, 0.6); }
  if (T > 120) s.brown += 0.45 / (min * 60) * Math.exp((T - nominal.T) / 21) * b.brownK * dt * clamp(s.t / (min * 14), 0.15, 1.25) * conv; s.hot += clamp((T - nominal.T) / 90, -1, 1) * dt; if (T > 100) s.loss += dt / (min * 60) * (0.13 + clamp((T - nominal.T) / 200, 0, 0.3)) * (s.Tc > 95 ? 2.2 : 0.8); s.dome = clamp(0.14 + s.hot / Math.max(60, s.t) * 1.3, 0, 0.9);
  return s;
}
export const cooked = s => s.Tc >= 95;
export function bakeState(s) { return s.Tc < 90 ? 'raw' : s.brown > 1.05 ? 'burnt' : s.brown > 0.72 ? 'dark' : s.brown < 0.24 ? 'pale' : 'perfect'; }
// tempo (s) até ficar no ponto com o forno em T(t)
export function estimate(b, pan, nominal, Tat, conv = 1, s0) { const s = s0 ? { ...s0 } : newBake(b, pan); let t = 0; const max = nominal.min * 60 * 3.2; while (t < max) { bakeStep(s, b, pan, Tat(t), 10, nominal, { conv }); t += 10; if (s.Tc >= 96.5 && s.brown >= 0.3) break; } return t; }
export function finish(s, b, pan, { drift = 0 } = {}) {
  const state = bakeState(s), raw = clamp((92 - s.Tc) / 40), rise = clamp(s.up * (1 - s.fall) * (1 - raw * 0.75)), moist = clamp(b.moist0 - s.loss + 0.12 + raw * 0.3), even = clamp(1 - drift / 110 - s.fall * 0.3 - b.lump * 0.25 - (1 - b.homog) * 0.8), brown = clamp(s.brown);
  const bell = clamp(1 - Math.max(0, Math.abs(s.brown - 0.46) - 0.14) * 2.4), want = BATTERS[b.type]?.air === 'none' ? 0.3 : 0.66, riseQ = clamp(rise / want), moistQ = clamp(1 - Math.abs(moist - 0.68) * 1.3 + 0.08);
  const q = clamp((riseQ * 0.42 + bell * 0.25 + moistQ * 0.18 + even * 0.15) * (state === 'raw' ? 0.35 : state === 'burnt' ? 0.3 : 1) * (1 - b.shell * 0.5) * (1 - b.tough * 0.35));
  return { state, q, sunk: clamp(s.fall * 0.8 + raw * 0.6 + b.over * 0.4), h: bakedH(b, pan, rise), crumb: { rise, moist, brown, dome: clamp(s.dome * (1 - s.fall) * (1 - raw)), dense: clamp(1.05 - rise * 1.15 + b.tough * 0.25), even, burnt: clamp((s.brown - 0.85) * 2) } };
}
// mistura de referência para itens que vieram prontos (debug, outra bancada)
export function protoMix(type, g = 400) { const P = PROTO[type] || PROTO.buttercream, m = newMix(); const T = Object.values(P.ing).reduce((a, b) => a + b, 0); for (const k in P.ing) m.ing[k] = P.ing[k] * g / T; m.homog = 1; m.air = m.foam = P.air ? (P.air[0] + P.air[1]) / 2 : 0; m.maxT = P.T ? P.T + 1 : 22; m.car = P.car ? 0.5 : 0; m.melt = 1; return m; }
