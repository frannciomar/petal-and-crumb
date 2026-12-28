import * as THREE from 'three';
import { BUILD, AUTHOR, QUALITY, STATIONS, VIEWS, ANCHORS, BENCH, SPAN } from './core/config.js';
import { createEvents } from './core/events.js';
import { loadSave } from './core/save.js';
import { createClock, createTasks } from './core/clock.js';
import { createStore } from './core/items.js';
import { createCake } from './core/cake.js';
import { createProgress } from './core/progress.js';
import { createNav } from './core/nav.js';
import { createInput } from './core/input.js';
import { createCarry } from './core/carry.js';
import { createThings } from './core/things.js';
import { createCaption } from './core/caption.js';
import { guessQuality, createAutoQuality } from './core/quality.js';
import { readParams, createDebug, createStats } from './core/debug.js';
import * as i18n from './core/i18n.js';
import './i18n/core.js';
import { createStage, QUALITY_CFG } from './render/stage.js';
import { setTextureSize } from './render/textures.js';
import { createMaterials } from './render/materials.js';
import { createKitchen } from './render/kitchen.js';
import { createSign } from './render/sign.js';
import { image, imageTexture } from './render/images.js';
import { createFx } from './fx/index.js';
import { createAudio } from './audio/audio.js';
import { createTheme } from './core/theme.js';
import { createMenu } from './core/menu.js';
import { createHelp } from './core/help.js';

const canvas = document.getElementById('c'), loadEl = document.getElementById('load'), P = readParams();
const MODS = { left: () => import('./left/index.js'), center: () => import('./center/index.js'), right: () => import('./right/index.js'), game: () => import('./game/index.js') };

async function boot() {
  const save = loadSave({ memory: P.nosave, reset: P.reset }), D = save.data, events = createEvents();
  D.lang = P.lang || D.lang || i18n.detectLang(); i18n.setLang(D.lang); loadEl.querySelector('span').textContent = i18n.t('loading');
  const auto = !QUALITY.includes(P.q) && D.quality === 'auto', settings = { quality: QUALITY.includes(P.q) ? P.q : auto ? D.autoQ || (D.autoQ = guessQuality()) : D.quality, lang: D.lang };
  setTextureSize(QUALITY_CFG[settings.quality]?.tex || 512);
  const stage = createStage(canvas, settings);
  // ctx: tudo o que um módulo recebe
  const ctx = window.PC = { THREE, BUILD, AUTHOR, STATIONS, VIEWS, ANCHORS, BENCH, SPAN, params: P, save, events, settings, stage, renderer: stage.renderer, scene: stage.scene, camera: stage.camera, i18n, t: i18n.t, nm: i18n.nm, time: 0, build: {}, job: null, mods: {}, image, imageTexture };
  ctx.clock = createClock(ctx, { speed: P.speed }); ctx.progress = createProgress(ctx, { mode: P.mode, era: P.era, all: P.all }); ctx.tasks = createTasks(ctx); ctx.store = createStore(ctx); ctx.cake = createCake(ctx);
  ctx.theme = createTheme(ctx);
  ctx.mats = createMaterials(ctx); ctx.kitchen = createKitchen(ctx); ctx.stations = stage.stations = ctx.kitchen.stations; ctx.kitchen.setEra(ctx.progress.era);
  ctx.audio = createAudio(ctx); ctx.nav = createNav(ctx); ctx.input = createInput(ctx, canvas); ctx.carry = createCarry(ctx); ctx.things = createThings(ctx); ctx.fx = createFx(ctx); ctx.caption = createCaption(ctx); ctx.say = ctx.caption.say; ctx.menu = createMenu(ctx); { const h = createHelp(ctx); ctx.aim = h.aim; ctx.tag = h.tag; ctx.nameOf = h.nameOf; ctx.help = h; } ctx.sign = o => createSign(ctx, o); ctx.debug = createDebug(ctx);
  ctx.tech = (id, q = 1, detail = {}) => events.emit('tech', { id, q: Math.max(0, Math.min(1, q)), station: ctx.nav.station, ...detail });
  ctx.buzz = p => { try { if (D.sound) navigator.vibrate?.(p); } catch { /* sem vibração */ } };
  ctx.setLang = l => { i18n.setLang(l); D.lang = settings.lang = i18n.getLang(); save.touch(); events.emit('lang', { lang: D.lang }); };
  ctx.setQuality = (q, byAuto = false) => { if (!byAuto) { D.quality = q; if (q === 'auto') q = D.autoQ = guessQuality(); } else D.autoQ = q; settings.quality = q; stage.setQuality(q); ctx.fx.setCap(stage.cfg.particles); save.touch(); events.emit('quality', { quality: q }); };
  events.on('era', ({ era }) => ctx.kitchen.setEra(era));
  // módulos dos agentes: um que falhe não derruba os outros
  for (const id in MODS) { if (P.only && P.only !== id) continue; try { ctx.mods[id] = await (await MODS[id]()).create(ctx) || {}; } catch (e) { console.error('[módulo ' + id + ']', e); ctx.mods[id] = {}; } }
  const mods = Object.entries(ctx.mods).filter(([, m]) => m.update), bad = {}; if (P.seed) ctx.debug.seed(P.seed); ctx.tasks.arm();
  const st = STATIONS[P.st] ? P.st : 'center', view = VIEWS[st][P.view] ? P.view : 'bench'; ctx.nav.go(st, view, { jump: true });
  let last = performance.now(), hidden = false; const autoQ = createAutoQuality(q => ctx.setQuality(q, true)), stats = P.debug ? createStats(ctx) : null;
  ctx.tick = dt => { ctx.time += dt; ctx.tasks.update(dt); ctx.input.update(dt); ctx.nav.update(dt); ctx.carry.update(dt); for (const [id, m] of mods) try { m.update(dt); } catch (e) { bad[id] = (bad[id] || 0) + 1; if (bad[id] < 4) console.error('[update ' + id + ']', e); } ctx.things.update(dt); ctx.help.update(dt); ctx.fx.update(dt); ctx.caption.update(dt); };
  let calm = 0; ctx.draw = dt => { stage.last = ctx.nav.station; stage.moving = ctx.nav.moving; calm = ctx.input.active || ctx.carry.item || ctx.nav.moving ? 0 : calm + dt; ctx.kitchen.garden.render(dt, ctx.camera.aspect > 0.8 || ctx.nav.moving || ctx.nav.station === 'center'); stage.render(dt, ctx.nav.station, ctx.nav.focusDist, ctx.nav.zoom > 0.3 || !VIEWS[ctx.nav.station].column.includes(ctx.nav.view), calm < 1.6); };
  const frame = now => { requestAnimationFrame(frame); const raw = Math.max(0, (now - last) / 1000); last = now; if (hidden) return; const dt = Math.min(0.05, raw); ctx.clock.update(raw); ctx.tick(dt); ctx.draw(dt); if (D.quality === 'auto' && !P.q) autoQ.update(raw, settings.quality); stats?.update(raw); };
  ctx.tick(0.001); stage.compile(); ctx.draw(0.016);
  addEventListener('resize', () => { stage.resize(); events.emit('resize', stage.size); });
  document.addEventListener('visibilitychange', () => { hidden = document.hidden; ctx.audio.suspend(hidden); autoQ.pause(); if (hidden) save.flush(); else last = performance.now(); }); addEventListener('pagehide', save.flush);
  requestAnimationFrame(t => { last = t; frame(t); }); loadEl.classList.add('off'); setTimeout(() => loadEl.remove(), 900); events.emit('ready', {}); document.documentElement.dataset.ready = '1';
}
boot().catch(e => { console.error(e); loadEl.querySelector('span').textContent = i18n.t('nogl'); });
