// Relógio do jogo (tempo real, ms) e tarefas longas (assar, gelar, secar). Continuam com o jogo fechado.
export function createClock(ctx, { speed = 1 } = {}) {
  const s = ctx.save.data.clock;
  if (Date.now() + s.offset < s.last) s.offset = s.last - Date.now();      // relógio do aparelho voltou: nunca anda para trás
  const clock = {
    speed,
    now: () => Date.now() + s.offset,
    advance(ms) { s.offset += ms; s.last = clock.now(); ctx.save.touch(); },
    update(rawDt) { if (clock.speed !== 1) s.offset += rawDt * 1000 * (clock.speed - 1); s.last = clock.now(); }
  };
  return clock;
}
export function createTasks(ctx) {
  const list = ctx.save.data.tasks, { clock, events } = ctx;
  let n = list.reduce((m, t) => Math.max(m, +t.id.slice(1) || 0), 0), armed = false, acc = 1;
  const get = t => typeof t === 'string' ? list.find(x => x.id === t) : t;
  const api = {
    list: f => f ? list.filter(typeof f === 'string' ? t => t.type === f : f) : [...list],
    get: id => get(id),
    // { type, station, dur (segundos), data, keep } — keep: segue contando depois de pronto (bolo que queima) até remove()
    add(o) { const t = { id: 't' + ++n, type: 'task', station: null, dur: 60, data: {}, keep: false, done: false, ...o, start: clock.now() }; list.push(t); ctx.save.touch(); events.emit('task:start', { task: t }); return t; },
    elapsed(t) { t = get(t); return t ? Math.max(0, (clock.now() - t.start) / 1000) : 0; },
    left(t) { t = get(t); return t ? Math.max(0, t.dur - api.elapsed(t)) : 0; },
    progress(t) { t = get(t); return t ? api.elapsed(t) / Math.max(0.001, t.dur) : 0; },      // passa de 1 quando sobra tempo
    remove(t) { t = get(t); const i = list.indexOf(t); if (i >= 0) { list.splice(i, 1); ctx.save.touch(); events.emit('task:remove', { task: t }); } return t; },
    next: () => list.filter(t => !t.done).sort((a, b) => api.left(a) - api.left(b))[0] || null,
    canSkip: () => ctx.progress.has('time_skip') && !!api.next(),
    // ampulheta: pula até a próxima tarefa ficar pronta. Devolve os segundos pulados.
    skip({ force = false } = {}) { const t = api.next(); if (!t || (!force && !ctx.progress.has('time_skip'))) return 0; const sec = api.left(t); clock.advance(sec * 1000 + 20); events.emit('clock:skip', { sec, task: t }); acc = 1; return sec; },
    arm() { armed = true; },         // main.js chama quando todos os módulos já escutam
    update(dt) {
      if (!armed || (acc += dt) < 0.2) return; acc = 0;
      for (const t of [...list]) if (!t.done && api.left(t) <= 0) { t.done = true; const late = api.elapsed(t) - t.dur; if (!t.keep) list.splice(list.indexOf(t), 1); ctx.save.touch(); events.emit('task:done', { task: t, late }); }
    }
  };
  return api;
}
