// AGENTE D — jogo: livro, modos, receitas, capítulos, combos, desafios, conquistas, visita guiada e ampulheta.
import '../i18n/game.js';
import { createGoals, giftName } from './goals.js';
import { byId } from './recipes.js';
import { createJob } from './job.js';
import { createPages } from './pages.js';
import { createBook } from './book.js';
import { createShelf } from './shelf.js';
import { createTutor } from './tutor.js';
import { createPopups } from './popups.js';
import { createAlbum } from './album.js';
import { createSwatches } from './swatches.js';
export async function create(ctx) {
  const st = ctx.save.slice('game', { total: 0, bestCombo: 0, job: null, best: {}, made: {}, seen: {}, chapters: {}, maxEra: 0, ach: {}, achBag: {}, dares: [], dareBag: {}, daresDone: 0, lastDare: null, album: [], page: 0, cover: 'wine', tutor: 0, picked: false });
  if (ctx.params.all) st.maxEra = 7; else if (ctx.params.era != null) st.maxEra = Math.max(st.maxEra, ctx.progress.storyEra);
  const { events, progress, audio } = ctx, pick = a => ctx.i18n.pick(a), goals = createGoals(ctx, st), job = createJob(ctx, st), album = createAlbum(ctx, st), pops = createPopups(ctx); let wipeAt = 0, pending = null, book;
  const act = {
    redraw: () => book?.redraw(), passed: job.passed, photo: a => album.image(a, () => book.redraw()), get wiping() { return ctx.time - wipeAt < 6 && wipeAt > 0; },
    mode(m) { st.picked = true; audio.play('good'); progress.setMode(m); ctx.save.touch(); book.go(m === 'story' ? ['story', st.job ? progress.storyEra : Math.min(st.maxEra, 7)] : 'recipes'); },
    era(e) { progress.setEra(e); audio.play('time'); book.redraw(); }, recipe(id) { book.show('recipe', id, book.section === 'story' ? 'story' : book.section === 'home' ? 'home' : 'recipes'); }, deny() { audio.play('error'); }, go: (s, sub) => { book.drop(); book.redraw(); book.go(sub == null ? s : [s, sub]); },
    start(id) { st.picked = true; if (progress.mode === 'story') { const e = eraOf(id); if (e !== progress.storyEra) progress.setEra(e); } book.close(); job.start(id); audio.play('fanfare', { vol: 0.5 }); }, stop() { job.stop(); book.redraw(); }, tick(id) { job.toggle(id); audio.play('good', { vol: 0.5 }); book.redraw(); },
    lang: l => ctx.setLang(l), quality(q) { ctx.setQuality(q); book.redraw(); }, sound(v) { audio.setEnabled(v); audio.unlock(); book.redraw(); }, cover(c) { book.setCover(c); ctx.save.touch(); book.redraw(); }, tutor() { job.active || (st.picked = false); book.close(); tutor.restart(); },
    part: 'all', pickPart(k) { act.part = k; book.redraw(); }, paint(part, id) { ctx.theme.set(part, id); audio.play('good', { vol: 0.4 }); book.redraw(); }, look() { book.close(); },
    wipe() { if (act.wiping) { ctx.save.wipe(); location.reload(); return; } wipeAt = ctx.time || 0.001; audio.play('error'); book.redraw(); }
  };
  const eraOf = id => byId(id).era;
  const pages = createPages(ctx, st, act); book = createBook(ctx, st, pages, { close() { if (ctx.job && !tutor.active) hint(1.2); } });
  const swatches = createSwatches(ctx, () => { act.part = 'wall'; book.open('kitchen'); }); events.on('theme', () => book.redraw()); const shelf = createShelf(ctx, st, goals), tutor = createTutor(ctx, st, book); let hintIn = 0, again = 0, idle = 0;
  // fala do passo atual: curta, com o tempo que falta se for espera
  const hint = (sec = 0) => { hintIn = sec || 0.001; };
  function speak() { const j = ctx.job; if (!j || book.isOpen) return; const cold = ctx.left?.oven?.cold; if (cold) { ctx.say('left.ovenOff', { vars: { T: cold }, sec: 6 }); ctx.things.glow('left.ovenKnob', true); setTimeout(() => ctx.things.glow('left.ovenKnob', false), 6000); return; } if (j.stepDef.id === 'adorns.model' && ctx.rightCoach?.()) return; const ord = { left: 0, center: 1, right: 2 }, where = j.stepDef.station, d = ord[where] - ord[ctx.nav.station], area = ctx.t('game.a.' + where), head = j.waiting ? undefined : d ? (d < 0 ? '← ' : '') + ctx.t('game.goto', { n: area }) + (d > 0 ? ' →' : '') : ctx.t('game.stepN', { a: j.doneCount + 1, b: j.total, n: area }); if (d && !j.waiting) tutor.guide([d < 0 ? 1 : -1, 0]); let s = pick(j.stepDef.t), k = s, vars; if (j.waiting && j.task) { k = 'game.waitMsg'; vars = { s, m: Math.max(1, Math.ceil(ctx.tasks.left(j.task) / 60)) }; } else if ((j.stepDef.done.times || 1) > 1) { k = 'game.count'; vars = { s, a: Math.min(j.count, j.stepDef.done.times), b: j.stepDef.done.times }; } ctx.say(k, { vars, head, sec: Math.min(12, 3 + s.length * 0.06) }); job.glow(); }
  events.on('input:empty', () => { if (!book.isOpen && ctx.job && !(tutor.active && st.tutor < 5)) { job.sync(true); speak(); } });
  events.on('job:step', () => { if (!book.isOpen) hint(1.4); }); events.on('job:tick', ({ step }) => { audio.play('good', { vol: 0.7 }); ctx.buzz(12); }); events.on('lang', () => { if (ctx.job && !book.isOpen) hint(0.4); });
  events.on('score', ({ add, src }) => { if (add >= 20) pops.show('+' + add, { big: src === 'tech' ? 1 : 1.25, color: src === 'tech' ? '#ffe2a0' : '#ffc3cf' }); });
  events.on('combo', ({ n, mult }) => { if (n >= 3) { audio.play('combo', { pitch: 1 + Math.min(n, 14) * 0.05 }); if (n % 3 === 0) pops.show(`×${mult}`, { color: '#ff9db0', big: 1.7 }); } });
  const news = []; let newsT = 0;
  events.on('ach', ({ id, def }) => { shelf.trophies(true); const g = giftName(def.gift); news.push(() => { audio.play('unlock'); ctx.buzz([20, 40, 20]); ctx.say(def.gift === 'time_skip' ? 'game.glassNew' : g ? 'game.achGift' : 'game.achGot', { vars: { n: pick(def.n), g: g ? (def.gift.startsWith('cover.') ? ctx.t('game.cover', { n: pick(g) }) : pick(g)) : '' }, top: true, sec: 5 }); }); });
  events.on('dare:done', ({ def }) => news.push(() => { audio.play('perfect'); ctx.say('game.dareGot', { vars: { n: def.pts }, top: true, sec: 3.5 }); }));
  // bolo pronto: foto, nota e página do veredito
  events.on('cake:finish', d => { const cake = structuredClone(d.cake || ctx.cake.data); const res = job.finish({ ...d, cake }); res.photo = album.add(cake, res); pending = { t: 7, age: 0, res }; ctx.save.touch(); });
  events.on('ready', () => { shelf.sync(); goals.deal(); job.resume(); if (ctx.job && !tutor.active) hint(2.5); });
  ctx.game = { swatches, state: st, job, goals, book, tutor, shelf };
  return { update(dt) {
    book.update(dt); shelf.update(dt); pops.update(dt); goals.update(dt); job.update(dt); tutor.update(dt);
    if (hintIn > 0 && (hintIn -= dt) <= 0 && (!tutor.active || st.tutor >= 7) && !news.length) speak();
    // parado e sem legenda: repete o que falta fazer
    if (ctx.job && !book.isOpen && !tutor.active && !ctx.input.active && !ctx.caption.on && !ctx.nav.locked && ctx.nav.view !== 'show') { if ((idle += dt) > (ctx.job.waiting ? 25 : 9)) { idle = 0; speak(); } } else idle = 0;
    if ((newsT -= dt) <= 0 && news.length) { news.shift()(); newsT = 4.5; if (!news.length && ctx.job) hint(5); }
    if ((again += dt) > 1) { again = 0; if (ctx.job) job.sync(); if (act.wiping === false && wipeAt) { wipeAt = 0; if (book.isOpen) book.redraw(); } }
    // a estação do centro mostra o bolo e a ficha primeiro; o livro abre depois, ou assim que o jogador sair da vitrine
    if (pending && ctx.nav.station === 'center' && ((pending.t -= dt) <= 0 || ((pending.age += dt) > 1.2 && ctx.nav.view !== 'show'))) { const { res } = pending; pending = null; if (res.opened != null) { audio.play('fanfare'); progress.setEra(res.opened); } book.show('result', res, 'home'); }
  } };
}
