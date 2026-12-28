// Receita ativa: acompanha os passos pelos eventos das estações. As partes correm em paralelo: enquanto uma assa, o jogo aponta outra.
import { byId } from './recipes.js';
import { CHAPTERS, PASS } from './chapters.js';
import { starsOf } from '../data/score.js';
import { match } from './goals.js';
export function createJob(ctx, st) {
  const { events, tasks, store } = ctx; let rec = null, glowing = [], glowLeft = 0;
  const S = () => st.job, step = id => rec.steps.find(s => s.id === id), isDone = s => !!S().done[s.id], parts = () => [...new Set(rec.steps.map(s => s.g))];
  const list = g => rec.steps.filter(s => s.g === g), first = g => list(g).find(s => !isDone(s));
  const ready = g => g !== 'build' || rec.parts.filter(p => p.kind === 'layer').every(p => !first(p.id)) || !!S().built;
  // espera: a próxima etapa do grupo depende de uma tarefa longa em andamento
  const waiting = s => !!s?.wait && tasks.list(t => s.wait.includes(t.type) && !t.done).length > 0;
  function current() {
    if (!rec) return null; const open = parts().map(first).filter(Boolean); if (!open.length) return null; const keep = open.find(s => s.g === S().g);
    const ok = s => ready(s.g) && !waiting(s); if (keep && ok(keep)) return keep; return open.find(ok) || open.find(waiting) || open[0];
  }
  let last = null, lastWait = false;
  function sync(quiet) {
    const s = current(); if (!s) { ctx.job = null; clearGlow(); return; } S().g = s.g; const w = waiting(s), index = rec.steps.indexOf(s), changed = s.id !== last || w !== lastWait; last = s.id; lastWait = w;
    ctx.job = { recipe: rec, step: index, stepDef: s, mode: S().mode, waiting: w, count: S().count[s.id] || 0, total: rec.steps.length, doneCount: rec.steps.filter(isDone).length, task: w ? tasks.list(t => s.wait.includes(t.type) && !t.done).sort((a, b) => tasks.left(a) - tasks.left(b))[0] : null };
    if (changed && !quiet) { events.emit('job:step', { index, step: s, waiting: w }); }
  }
  const poured = id => { const w = ctx.left?.want?.(id); return !!w && w.have >= w.g * 0.8; };       // já está na tigela: não precisa piscar
  function clearGlow() { for (const id of glowing) ctx.things.glow(id, false); glowing = []; }
  function glow(sec = 12) { clearGlow(); if (!ctx.job || ctx.job.waiting) return; glowing = (ctx.job.stepDef.hint || []).filter(id => ctx.things.get(id) && !(id.startsWith('ing.') && poured(id.slice(4)))); for (const id of glowing) ctx.things.glow(id); glowLeft = sec; }
  const mark = (s, by) => { if (!isDone(s)) { S().done[s.id] = by; if (s.g === 'build') S().built = true; ctx.save.touch(); } };
  // no centro, empilhar ou cobrir esconde o que ficou para trás (calda, recheio): não dá mais para voltar
  const n0 = s => (S().count[s.id] || 0) + 1 >= (s.done.times || 1);
  // sucesso num passo "forte" (massa pronta, assado, peça terminada) prova que os anteriores do mesmo grupo foram feitos
  function hit(g, name, d) {
    const l = list(g), i0 = l.findIndex(s => !isDone(s)); if (i0 < 0) return false;
    for (let i = i0; i < l.length; i++) { const s = l[i]; if (i > i0 && !s.strong && g !== 'build') continue; if (!hits(s, name, d)) continue;
      if (g !== 'build' || s.strong || (n0(s) && /\.(stack|coat|glaze)$/.test(s.id))) for (let k = i0; k < i; k++) mark(l[k], 'skip');
      const n = S().count[s.id] = (S().count[s.id] || 0) + 1; ctx.save.touch(); if (n >= (s.done.times || 1)) { mark(s, 'ok'); events.emit('job:tick', { step: s }); } return true; }
    return false;
  }
  // etapa de juntar ingredientes: termina quando todos eles caíram na tigela
  function added(s, d) { const need = s.done.adds; if (!need?.includes(d.id)) return false; if (d.target && d.g < d.target * 0.5) return false; const all = S().adds ||= {}, got = Array.isArray(all[s.id]) || !all[s.id] ? (all[s.id] = {}) : all[s.id]; got[d.id] = d.vessel || 1; return need.every(i => got[i] === got[d.id]); }
  function hits(s, name, d) { if (name === 'ing:add') return added(s, d); if (s.done.sprinkles) return name === 'cake:change' && rec.build.sprinkles.some(t => d.cake?.sprinkles?.some(x => x.type === t && x.pts?.length)); return match(s.done, name, d); }
  function onEvent(name, d) {
    if (!rec || name.startsWith('job') || name.startsWith('input') || name.startsWith('nav') || name === 'score') return; const now = S().g, order = [now, ...parts().filter(g => g !== now)];
    if (name === 'bake:out' && d.state === 'raw') return; if (name === 'ing:add') { const own = order.find(g => first(g)?.done.adds?.includes(d.id)); if (own && hit(own, name, d)) sync(); return; } if (order.some(g => hit(g, name, d)) || name.startsWith('task') || name === 'clock:skip') sync();
  }
  // o que já está pronto na cozinha conta
  function adopt() { const used = new Set(), take = f => { const i = store.list().find(x => !used.has(x.id) && f(x)); if (i) used.add(i.id); return i; };
    for (const p of rec.parts) { const n = p.kind === 'layer' ? p.count : 1; let got = 0; while (got < n && take(x => x.kind === p.kind && x.type === p.type)) got++; if (got >= n) for (const s of list(p.id)) mark(s, 'have'); } }
  const api = {
    get recipe() { return rec; }, get active() { return !!rec; }, current, sync, glow, clearGlow, isDone, step,
    start(id, mode = ctx.progress.mode) {
      rec = byId(id); if (!rec) return false; st.job = { id, mode, done: {}, count: {}, points: 0, g: rec.steps[0].g, at: ctx.clock.now() }; last = null; adopt(); st.seen[id] = true; ctx.save.touch(); sync(true); events.emit('job:start', { recipe: rec }); last = null; sync(); return true;
    },
    resume() { if (!st.job) return; rec = byId(st.job.id); if (!rec) { st.job = null; return; } last = null; sync(); },
    stop() { rec = null; st.job = null; last = null; ctx.job = null; clearGlow(); ctx.save.touch(); events.emit('job:stop', {}); },
    // conferir à mão, na página do livro: destrava quem fez de outro jeito
    toggle(id) { const s = step(id); if (!s) return; if (isDone(s)) { delete S().done[id]; S().count[id] = 0; } else mark(s, 'hand'); ctx.save.touch(); sync(); },
    // bolo entregue: nota, estrelas, recorde e capítulo
    finish(d) {
      let score = d.score; const cake = d.cake || ctx.cake.data; let j = d.result?.parts ? d.result : null; if (!j && (rec || typeof score !== 'object')) try { j = ctx.build.judge?.(cake, rec || undefined); } catch (e) { console.error('[jurados]', e); } j ||= typeof score === 'object' && score ? score : { total: +score || 0, parts: {}, notes: [] };
      score = Math.round(Math.max(0, Math.min(100, j.total || 0))); const r = rec, points = r ? S().points || 0 : 0, res = { recipe: r, score, parts: j.parts || {}, notes: j.notes || [], stars: starsOf(score), points, best: r ? st.best[r.id] || 0 : 0 };
      if (r) { const mode = S().mode; st.best[r.id] = Math.max(res.best, score); st.made[r.id] = (st.made[r.id] || 0) + 1; events.emit('job:done', { recipe: r, score }); api.stop(); if (mode === 'story') res.opened = api.chapter(r.era); }
      return res;
    },
    passed: era => Object.keys(st.best).filter(id => st.best[id] >= PASS && byId(id)?.era === era).length,
    chapter(era) { if (st.chapters[era] || api.passed(era) < CHAPTERS[era].need) return null; st.chapters[era] = ctx.clock.now(); events.emit('chapter:done', { era }); if (era + 1 < CHAPTERS.length && st.maxEra <= era) { st.maxEra = era + 1; ctx.save.touch(); return era + 1; /* a cozinha muda de época quando o livro abre: game/index.js */  } ctx.save.touch(); return null; },
    update(dt) { if (glowLeft > 0 && (glowLeft -= dt) <= 0) clearGlow(); }
  };
  events.on('*', onEvent);
  return api;
}
