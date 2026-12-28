// Diagramador das páginas: recebe blocos, mede, quebra em páginas e guarda as áreas tocáveis.
// Página = { ops: [g => ...], hits: [{ x, y, w, h, fn }], sec, art }
import { starsOf as starsFor } from '../data/score.js';
import * as A from './art.js';
import { RECIPES, byId, ofEra, ofOccasion } from './recipes.js';
import { listing } from './cookbook.js';
import { CHAPTERS } from './chapters.js';
import { ACHIEVEMENTS, DARES, COVERS, COVER_NAMES, giftName, progressOf, rankOf } from './goals.js';
import { ERAS, OCCASIONS, PANS, BATTERS, CREAMS, PASTES } from '../data/catalog.js';
import { colorsOf, colorsNow, paletteName } from './swatches.js';
const L = 64, R = A.PW - 56, W = R - L, TOP = 70, BOT = A.PH - 74;
export const TABS = [['home', 'home'], ['story', 'column'], ['recipes', 'cake'], ['goals', 'trophy'], ['album', 'photo'], ['kitchen', 'palette'], ['setup', 'setup']];
export function createPages(ctx, st, act) {
  const { t, i18n } = ctx, pick = i18n.pick, eraImg = {}, meas = document.createElement('canvas').getContext('2d');
  for (let i = 0; i < 8; i++) ctx.image(`era-${i}.jpg`).then(im => { if (im) { eraImg[i] = im; act.redraw(); } });
  const F = (s, o = '') => `${o ? o + ' ' : ''}${s}px ${A.SERIF}`;
  function paper(sec) {
    const pages = []; let p, y;
    const P = {
      pages, get y() { return y; }, set y(v) { y = v; }, get page() { return p; },
      next(art) { p = { ops: [], hits: [], sec, art: art || p?.art }; pages.push(p); y = TOP; return P; },
      room(h) { if (y + h > BOT) P.next(); }, op(f) { p.ops.push(f); }, hit(x, Y, w, h, fn) { p.hits.push({ x, y: Y, w, h, fn }); }, gap(n) { y += n; },
      lines(text, font, w) { meas.font = font; const out = []; for (const par of String(text).split('\n')) { let l = ''; for (const word of par.split(' ')) { const n = l ? l + ' ' + word : word; if (l && meas.measureText(n).width > w) { out.push(l); l = word; } else l = n; } out.push(l); } return out; },
      text(text, { size = 31, style = '', color = A.INK, x = L, w = W, lh = 1.3, align = 'left', keep = true } = {}) { const font = F(size, style), ls = P.lines(text, font, w), h = size * lh; if (keep) P.room(Math.min(ls.length * h, 400)); for (const l of ls) { P.room(h); const Y = y + size; p.ops.push(g => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(l, align === 'center' ? x + w / 2 : align === 'right' ? x + w : x, Y); }); y += h; } return P; },
      title(text, sub) { let size = 54; meas.font = F(size); while (size > 36 && meas.measureText(text).width > W) meas.font = F(size -= 2); P.text(text, { size, color: A.RED, align: 'center', lh: 1.15 }); if (sub) P.text(sub, { size: 29, style: 'italic', color: A.SOFT, align: 'center' }); y += 12; const Y = y; P.op(g => A.rule(g, L + 60, Y, W - 120)); y += 30; return P; },
      head(text) { P.room(120); y += 8; P.text(text, { size: 37, color: A.RED }); const Y = y; P.op(g => { g.strokeStyle = A.GOLD; g.lineWidth = 1.5; g.beginPath(); g.moveTo(L, Y); g.lineTo(R, Y); g.stroke(); }); y += 12; return P; },
      // linha tocável de índice: ícone, texto, nota à direita
      entry(text, { sub, right, stars, icon, on = true, fn, size = 34, mark } = {}) { const x = icon ? L + 62 : L, w = W - (icon ? 62 : 0) - (right || stars != null ? 130 : 0), ls = P.lines(text, F(size), w), sl = sub ? P.lines(sub, F(27, 'italic'), W - (icon ? 62 : 0)) : [], h = Math.max(76, 14 + ls.length * size * 1.18 + sl.length * 33 + 10); P.room(h); const Y = y, c = on ? A.INK : '#ab9680';
        P.op(g => { if (mark) { g.fillStyle = 'rgba(181,131,44,.16)'; g.fillRect(L - 14, Y, W + 28, h - 4); } if (icon) A.icon(g, icon, L + 24, Y + h / 2 - 3, 21, on ? A.RED : '#c0ab92'); g.textAlign = 'left'; g.fillStyle = c; g.font = F(size); ls.forEach((l, i) => g.fillText(l, x, Y + 10 + size * (0.92 + i * 1.18))); g.font = F(27, 'italic'); g.fillStyle = on ? A.SOFT : '#b9a68f'; sl.forEach((l, i) => g.fillText(l, x, Y + 14 + ls.length * size * 1.18 + 24 + i * 33)); if (right) { g.textAlign = 'right'; g.font = F(29); g.fillStyle = A.SOFT; g.fillText(right, R, Y + 10 + size * 0.92); } if (stars != null) for (let i = 0; i < 3; i++) A.star(g, R - 88 + i * 36, Y + 30, 14, i < stars); g.strokeStyle = 'rgba(122,90,69,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, Y + h - 3); g.lineTo(R, Y + h - 3); g.stroke(); });
        if (fn) P.hit(L - 20, Y, W + 40, h, fn); y += h; return P; },
      seal(text, fn, { color = A.RED } = {}) { P.room(110); const Y = y + 8, size = 35, w = Math.min(W, (meas.font = F(size), meas.measureText(text).width) + 90), x = L + (W - w) / 2; P.op(g => { g.fillStyle = color; g.globalAlpha = 0.92; g.beginPath(); g.moveTo(x, Y); g.lineTo(x + w, Y); g.lineTo(x + w - 20, Y + 38); g.lineTo(x + w, Y + 76); g.lineTo(x, Y + 76); g.lineTo(x + 20, Y + 38); g.closePath(); g.fill(); g.globalAlpha = 1; g.fillStyle = '#fdf1da'; g.font = F(size); g.textAlign = 'center'; g.fillText(text, x + w / 2, Y + 50, w - 50); }); P.hit(x - 10, Y - 10, w + 20, 96, fn); y += 98; return P; }
    }; P.next(); return P;
  }
  const starsOf = id => starsFor(st.best[id] ?? 0), open = r => ctx.progress.mode === 'creator' || r.era <= st.maxEra;
  const recipeRow = (P, r) => { const ok = open(r); P.entry(pick(r.n), { on: ok, icon: 'cake', stars: ok ? starsOf(r.id) : null, mark: st.job?.id === r.id, sub: ok ? r.occasions.map(o => pick(OCCASIONS[o].n)).join(' · ') : t('game.lockedRecipe', { n: r.era + 1 }), fn: ok ? () => act.recipe(r.id) : () => act.deny() }); };
  const cakeArt = r => g => { A.paper(g); A.frame(g, 60, 60, A.PW - 120, A.PH - 120); A.drawCake(g, r, A.PW / 2, A.PH * 0.68, 540, 560); g.textAlign = 'center'; g.fillStyle = A.RED; g.font = F(44); g.fillText(pick(r.n), A.PW / 2, A.PH * 0.86, 600); };
  const eraArt = e => g => { A.paper(g); A.drawEra(g, e, 64, 250, A.PW - 128, 480, eraImg[e]); g.textAlign = 'center'; g.fillStyle = A.RED; g.font = F(46); g.fillText(pick(ERAS[e].n), A.PW / 2, 180, 620); g.fillStyle = A.SOFT; g.font = F(32, 'italic'); g.fillText(pick(CHAPTERS[e].years), A.PW / 2, 800); };
  const S = {
    home() {
      const P = paper('home'), f = RECIPES[(st.total | 0) % RECIPES.length]; P.page.art = cakeArt(st.job ? byId(st.job.id) : f); P.gap(26); P.text('PETAL & CRUMB', { size: 70, color: A.RED, align: 'center', lh: 1.1 }); P.text(t('game.sub'), { size: 32, style: 'italic', color: A.SOFT, align: 'center' }); P.gap(16); { const Y = P.y; P.op(g => A.rule(g, L + 60, Y, W - 120)); P.gap(26); }
      if (st.job) { const r = byId(st.job.id); P.entry(t('game.continue', { n: pick(r.n) }), { icon: 'whisk', sub: t('game.stepOf', { a: Object.keys(st.job.done).length, b: r.steps.length }), mark: true, fn: () => act.recipe(r.id) }); P.gap(10); }
      for (const m of ['story', 'creator']) { const on = ctx.progress.mode === m && st.picked; P.entry(t('game.' + m), { size: 46, icon: m === 'story' ? 'column' : 'star', sub: t(`game.${m}D`), mark: on, right: '', fn: () => act.mode(m) }); }
      if (!st.job && !Object.keys(st.best).length) { const r = RECIPES.filter(open).sort((a, b) => a.diff - b.diff || (ctx.progress.mode === 'creator' ? b.era - a.era : a.era - b.era))[0]; if (r) P.entry(t('game.first', { n: pick(r.n) }), { icon: 'cake', sub: t('game.firstD'), mark: true, fn: () => act.recipe(r.id) }); }
      P.gap(18); P.text(`${pick(rankOf(st.total)[1])} · ${t('game.points', { n: st.total })}`, { size: 31, align: 'center' });
      { const room = BOT - 110 - P.y, Y = P.y; if (room > 150) P.op(g => A.drawCake(g, st.job ? byId(st.job.id) : f, A.PW / 2, Y + room - 26, 360, Math.min(300, room - 50))); }
      P.y = Math.max(P.y, BOT - 92); P.text(t('game.by', { a: ctx.AUTHOR }), { size: 30, style: 'italic', color: A.SOFT, align: 'center' }); P.text(ctx.BUILD, { size: 27, color: A.SOFT, align: 'center' });
      P.next(); P.title(t('game.how')); for (const [k, ic] of [['swipe', 'swipe'], ['up', 'updown'], ['tap', 'tap'], ['drag', 'spatula'], ['pinch', 'pinch'], ['lost', 'star']]) P.entry(t(`game.h.${k}`), { icon: ic, sub: t(`game.h.${k}D`) }); return P.pages;
    },
    story() {
      const out = []; CHAPTERS.forEach((c, e) => { const P = paper('story'), ok = e <= st.maxEra, got = Math.min(c.need, act.passed(e)); P.page.art = eraArt(e); P.page.era = e; P.text(t('game.chapter', { n: e + 1 }), { size: 28, style: 'italic', color: A.SOFT, align: 'center' }); P.title(pick(ERAS[e].n), pick(c.years)); { const Y = P.y; P.op(g => { g.globalAlpha = ok ? 1 : 0.35; A.drawEra(g, e, L + 40, Y, W - 80, 260, eraImg[e]); g.globalAlpha = 1; }); P.gap(286); } P.text(pick(c.intro)); P.gap(14);
        if (!ok) { P.text(t('game.locked'), { style: 'italic', color: A.RED }); out.push(...P.pages); return; }
        for (const x of c.facts) { const y = pick(x.y); P.room(120); P.text(y, { size: 32, style: 'bold', color: A.GOLD }); P.text(pick(x.t), { size: 30 }); P.gap(10); }
        P.head(t('game.tab.recipes')); for (const r of ofEra(e)) recipeRow(P, r); P.gap(12); P.text(st.chapters[e] ? t('game.closed') : t('game.need', { a: got, b: c.need }), { style: 'italic', color: A.SOFT, align: 'center' });
        if (ctx.progress.mode === 'story') { if (ctx.progress.storyEra === e) P.text(t('game.cookingEra'), { size: 29, style: 'italic', color: A.SOFT, align: 'center' }); else P.seal(t('game.cookEra'), () => act.era(e)); } out.push(...P.pages); }); return out;
    },
    recipes() { const P = paper('recipes'); P.title(t('game.tab.recipes'), t('game.byOccasion')); for (const o in OCCASIONS) { P.head(pick(OCCASIONS[o].n)); const l = ofOccasion(o); P.page.art ||= cakeArt(l[0]); for (const r of l) recipeRow(P, r); P.gap(10); } return P.pages; },
    goals() {
      const P = paper('goals'); P.title(t('game.dares'), t('game.daresD')); P.page.art = eraArt(ctx.progress.era); for (const id of st.dares) { const d = DARES.find(x => x.id === id); if (d) P.entry(pick(d.n), { icon: 'star', sub: `${progressOf(st.dareBag, d)}/${d.done.times || 1} · +${d.pts}` }); }
      P.gap(16); P.head(t('game.ach')); for (const a of ACHIEVEMENTS) { const got = !!st.ach[a.id], n = a.done.times || 1, g = giftName(a.gift); let sub = pick(a.how); if (g) sub += ' ' + t('game.gift', { n: a.gift.startsWith('cover.') ? t('game.cover', { n: pick(g) }) : pick(g) }); P.entry(pick(a.n), { icon: a.icon, on: got, sub, right: got ? '✓' : n > 1 ? `${progressOf(st.achBag, a)}/${n}` : '' }); } return P.pages;
    },
    album() {
      const P = paper('album'); P.title(t('game.tab.album')); if (!st.album.length) { P.gap(60); P.text(t('game.albumEmpty'), { align: 'center', style: 'italic', color: A.SOFT }); return P.pages; }
      [...st.album].reverse().forEach((a, i) => { const s = 300, x = L + (i % 2) * (W - s); if (i % 2 === 0) P.room(s + 96); const Y = P.y, im = act.photo(a); P.op(g => { g.save(); g.translate(x + s / 2, Y + s / 2 + 20); g.rotate(((i * 37) % 7 - 3) * 0.008); g.fillStyle = '#fffaf0'; g.shadowColor = 'rgba(60,30,10,.35)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillRect(-s / 2, -s / 2, s, s + 62); g.shadowColor = 'transparent'; if (im?.width) g.drawImage(im, -s / 2 + 12, -s / 2 + 12, s - 24, s - 24); g.fillStyle = A.INK; g.textAlign = 'center'; g.font = F(25, 'italic'); g.fillText(a.id ? pick(byId(a.id)?.n || []) || '' : t('game.free'), 0, s / 2 + 18, s - 20); g.font = F(24); g.fillStyle = A.RED; g.fillText(String(a.score), 0, s / 2 + 48); g.restore(); }); if (i % 2 || i === st.album.length - 1) P.gap(s + 100); }); return P.pages;
    },
    kitchen() {
      const P = paper('kitchen'), T = ctx.theme, c = T.choice, now = colorsNow(ctx), part = act.part, all = c.wall === c.furniture && c.wall === c.tools, cur = part === 'all' ? (all ? c.wall : null) : c[part], shape = c.shape;
      P.page.art = g => { A.paper(g); A.drawKitchen(g, 64, 330, A.PW - 128, 400, now, shape); g.textAlign = 'center'; g.fillStyle = A.RED; g.font = F(46); g.fillText(t('game.tab.kitchen'), A.PW / 2, 250); }; P.title(t('game.tab.kitchen')); P.y -= 8; { const Y = P.y; P.op(g => A.drawKitchen(g, L, Y, W, 222, now, shape)); P.gap(244); }
      // o que pintar
      { const o = ['all', 'wall', 'furniture', 'tools'], Y = P.y, h = 66, w = W / 4; o.forEach((k, i) => { const x = L + i * w, on = k === part; P.op(g => { g.fillStyle = on ? A.RED : 'rgba(181,131,44,.16)'; g.beginPath(); g.roundRect(x + 4, Y, w - 8, h - 8, 26); g.fill(); g.fillStyle = on ? '#fdf1da' : A.INK; g.font = F(30); g.textAlign = 'center'; g.fillText(t('game.k.' + k), x + w / 2, Y + 39, w - 22); }); P.hit(x, Y - 4, w, h + 4, () => act.pickPart(k)); }); P.gap(h + 6); }
      { const p = T.PALETTES.find(q => q.id === cur); P.text(p ? paletteName(ctx, p) : t('game.k.mixed'), { size: 33, align: 'center', style: 'italic', color: A.SOFT }); P.gap(8); }
      { const Y = P.y, w = W / 5, h = 112; T.PALETTES.forEach((p, i) => { const x = L + (i % 5 + 0.5) * w, y = Y + ((i / 5 | 0) + 0.5) * h; P.op(g => { A.swatch(g, x, y, 43, colorsOf(ctx, p.id), p.id === cur); if (p.id === 'era') A.icon(g, 'column', x, y, 20, '#fffaf0'); }); P.hit(x - w / 2, y - h / 2, w, h, () => act.paint(part, p.id)); }); }
      P.next(); P.title(t('game.k.tiles'), t('game.k.tilesD')); { const Y = P.y, w = W / 2, h = 206; T.SHAPES.forEach((s, i) => { const x = L + (i % 2) * w, y = Y + (i >> 1) * h, on = s === shape; P.op(g => { A.tiles(g, x + 10, y + 6, w - 20, 136, s, now.tile, 46); g.strokeStyle = on ? A.RED : 'rgba(122,90,69,.4)'; g.lineWidth = on ? 6 : 1.5; g.strokeRect(x + 10, y + 6, w - 20, 136); g.fillStyle = on ? A.RED : A.INK; g.font = F(30); g.textAlign = 'center'; g.fillText(t('game.k.s.' + s), x + w / 2, y + 180, w - 16); }); P.hit(x, y, w, h, () => act.paint('shape', s)); }); P.gap(h * 3 + 6); } P.seal(t('game.k.see'), act.look); return P.pages;
    },
    setup() {
      const P = paper('setup'), row = (label, opts, cur, fn) => { P.head(label); let x = L; const h = 70; P.room(h + 8); for (const [k, n] of opts) { meas.font = F(32); const w = meas.measureText(n).width + 44; if (x + w > R + 10) { x = L; P.gap(h + 4); P.room(h); } const X = x, Y = P.y, on = k === cur; P.op(g => { g.strokeStyle = on ? A.RED : 'transparent'; g.lineWidth = 3; if (on) { g.beginPath(); g.ellipse(X + w / 2, Y + 32, w / 2, 29, -0.03, 0, 7); g.stroke(); } g.fillStyle = on ? A.RED : A.INK; g.font = F(32); g.textAlign = 'center'; g.fillText(n, X + w / 2, Y + 43); }); P.hit(X, Y - 4, w, h, () => fn(k)); x += w + 8; } P.gap(h + 10); };
      P.title(t('game.tab.setup')); row(t('game.lang'), [['pt', 'Português'], ['es', 'Español'], ['en', 'English']], i18n.getLang(), act.lang); row(t('game.gfx'), ['auto', 'low', 'medium', 'high'].map(q => [q, t('game.q.' + q)]), ctx.save.data.quality, act.quality); row(t('game.sound'), [[true, t('game.on')], [false, t('game.off')]], ctx.audio.enabled, act.sound);
      const cs = Object.keys(COVERS).filter(c => c === 'wine' || ctx.progress.has('cover.' + c)); if (cs.length > 1) row(t('game.bookCover'), cs.map(c => [c, pick(COVER_NAMES[c])]), st.cover, act.cover);
      P.gap(12); P.entry(t('game.tutorAgain'), { icon: 'book', fn: act.tutor }); P.entry(act.wiping ? t('game.wipe2') : t('game.wipe'), { icon: 'fire', fn: act.wipe });
      P.next(eraArt(7)); P.title(t('game.credits')); P.gap(40); P.text('PETAL & CRUMB', { size: 58, color: A.RED, align: 'center' }); P.text(ctx.BUILD, { size: 32, align: 'center', color: A.SOFT }); P.gap(50); P.text(t('game.creditsD'), { size: 31, style: 'italic', color: A.SOFT, align: 'center' }); P.text(ctx.AUTHOR, { size: 52, align: 'center' }); { const Y = P.y + 230; P.op(g => A.drawCake(g, byId('garden_wedding'), A.PW / 2, Y + 90, 330, 290)); } return P.pages;
    },
    recipe(id) {
      const r = byId(id), P = paper('recipe'), on = st.job?.id === id, art = cakeArt(r), li = i18n.LANGS.indexOf(i18n.getLang()); P.page.art = art; P.title(pick(r.n), r.occasions.map(o => pick(OCCASIONS[o].n)).join(' · ')); { const Y = P.y; P.op(g => A.drawCake(g, r, A.PW / 2, Y + 256, 400, 240)); P.gap(316); }
      { const Y = P.y; P.op(g => { g.font = F(29); g.fillStyle = A.SOFT; g.textAlign = 'left'; g.fillText(`${pick(ERAS[r.era].n)} · ${t('game.difficulty')}`, L, Y + 28, 440); for (let i = 0; i < 5; i++) A.icon(g, 'whisk', R - 150 + i * 36, Y + 18, 17, i < r.diff ? A.RED : '#d6c3a5'); }); P.gap(48); } P.text(pick(r.story), { size: 30 }); if (st.best[id] != null) P.text(t('game.bestScore', { n: st.best[id] }), { size: 29, style: 'italic', color: A.SOFT }); P.gap(6);
      if (!on) P.seal(t('game.make'), () => act.start(id)); P.next(); P.title(t('game.ingredients'));
      for (const p of r.parts) { const C = { layer: BATTERS, cream: CREAMS, paste: PASTES }[p.kind][p.type]; P.room(150); P.text(`${t('game.part.' + p.kind)}: ${pick(C.n)}`, { size: 33, color: A.RED }); P.text(listing(p.ing, li), { size: 29 }); if (p.kind === 'layer') P.text(`${pick(PANS[p.pan].n)} · ${p.T} °C · ${p.min} min${p.count > 1 ? ' · ' + t('game.total', { n: p.count }) : ''}`, { size: 28, style: 'italic', color: A.SOFT }); P.gap(14); }
      P.next(); P.title(t('game.steps')); if (on) { P.text(t('game.tickHint'), { size: 27, style: 'italic', color: A.SOFT }); P.gap(8); } let g0 = null, n = 0;
      for (const s of r.steps) {
        if (s.g !== g0) { g0 = s.g; const p = r.parts.find(x => x.id === s.g); P.room(260); P.head((p ? pick({ layer: BATTERS, cream: CREAMS, paste: PASTES }[p.kind][p.type].n) : t('game.g.' + s.g)) + ' · ' + t('game.a.' + s.station)); }
        n++; const T = pick(s.t), ls = P.lines(T, F(30), W - 62), wy = s.why && P.lines(pick(s.why), F(27, 'italic'), W - 62), h = ls.length * 39 + (wy ? wy.length * 34 + 6 : 0) + 18; P.room(h); const Y = P.y, ok = on && !!st.job.done[s.id], cur = on && ctx.job?.stepDef === s, k = n;
        P.op(g => { if (cur) { g.fillStyle = 'rgba(181,131,44,.18)'; g.fillRect(L - 16, Y - 2, W + 32, h - 4); } if (on) A.check(g, L + 20, Y + 24, 18, ok); else { g.fillStyle = A.RED; g.textAlign = 'center'; g.font = F(30); g.fillText(k, L + 20, Y + 30); } g.textAlign = 'left'; g.font = F(30); g.fillStyle = ok ? A.SOFT : A.INK; ls.forEach((l, i) => g.fillText(l, L + 62, Y + 30 + i * 39)); if (wy) { g.font = F(27, 'italic'); g.fillStyle = A.SOFT; wy.forEach((l, i) => g.fillText(l, L + 62, Y + 34 + ls.length * 39 + i * 34)); } });
        if (on) P.hit(L - 24, Y - 8, 120, Math.max(84, h * 0.6), () => act.tick(s.id)); P.gap(h);
      }
      P.gap(14); if (on) P.entry(t('game.drop'), { icon: 'fire', fn: act.stop }); else P.seal(t('game.make'), () => act.start(id)); return P.pages;
    },
    result(res) {
      const P = paper('result'), r = res.recipe; P.page.art = r ? cakeArt(r) : eraArt(ctx.progress.era); P.title(t('game.result'), r ? pick(r.n) : t('game.free')); const Y = P.y, im = res.photo; P.op(g => { const s = 280, x = L + (W - s) / 2; g.fillStyle = '#fffaf0'; g.shadowColor = 'rgba(60,30,10,.35)'; g.shadowBlur = 14; g.fillRect(x, Y, s, s + 14); g.shadowColor = 'transparent'; if (im?.width) g.drawImage(im, x + 12, Y + 12, s - 24, s - 24); else if (r) A.drawCake(g, r, x + s / 2, Y + 220, 210, 180); g.fillStyle = A.RED; g.font = F(84); g.textAlign = 'center'; g.fillText(res.score, A.PW / 2, Y + 376); for (let i = 0; i < 3; i++) A.star(g, A.PW / 2 - 60 + i * 60, Y + 418, 24, i < res.stars); }); P.gap(456);
      P.text(t('game.pass' + res.stars), { size: 32, align: 'center' }); P.gap(8);
      for (const k of ['structure', 'bake', 'finish', 'decor', 'harmony']) if (res.parts[k] != null) { P.room(48); const y = P.y, v = Math.max(0, Math.min(1, res.parts[k])); P.op(g => { g.font = F(29); g.fillStyle = A.INK; g.textAlign = 'left'; g.fillText(t('game.p.' + k), L, y + 28); g.fillStyle = 'rgba(122,90,69,.22)'; g.fillRect(L + 270, y + 10, W - 270, 20); g.fillStyle = A.GOLD; g.fillRect(L + 270, y + 10, (W - 270) * v, 20); }); P.gap(44); }
      for (const n of res.notes.slice(0, 4)) P.text('· ' + (typeof n === 'string' ? t(n) : t(n.key, n.vars)), { size: 28, color: A.SOFT }); if (r) { P.gap(6); P.text(t('game.earned', { n: res.points }), { size: 29, style: 'italic', align: 'center', color: A.SOFT }); }
      if (res.opened != null) P.seal(t('game.opened', { n: pick(ERAS[res.opened].n) }), () => act.go('story', res.opened)); return P.pages;
    }
  };
  // livro inteiro: seções fixas; a receita aberta ou o veredito entram logo depois da seção de onde vieram
  function build(extra) { const all = []; for (const [id] of TABS) { all.push(...S[id]()); if (extra?.after === id) all.push(...S[extra.kind](extra.arg)); } return all; }
  const paint = (g, p, i, n) => { A.paper(g); for (const f of p.ops) f(g); g.textAlign = 'center'; g.fillStyle = A.SOFT; g.font = F(25, 'italic'); g.fillText(String(i + 1), A.PW / 2, A.PH - 28); if (i + 1 < n) { g.strokeStyle = A.GOLD; g.lineWidth = 3; g.beginPath(); g.moveTo(A.PW - 52, A.PH - 46); g.lineTo(A.PW - 36, A.PH - 36); g.lineTo(A.PW - 52, A.PH - 26); g.stroke(); } A.gutter(g, -1); };
  const paintLeft = (g, p) => { (p.art || cakeArt(RECIPES[0]))(g); A.gutter(g, 1); };
  return { build, paint, paintLeft };
}
