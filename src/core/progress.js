import { UNLOCKABLE, ERAS, EQUIP } from '../data/catalog.js';
// O que está liberado. O agente D decide QUANDO liberar; as estações só perguntam has(id).
export function createProgress(ctx, force = {}) {
  const p = ctx.save.data.progress; p.mode ||= 'creator'; p.era ??= 0; p.unlocked ||= [];
  if (force.mode) p.mode = force.mode; if (force.era != null) p.era = force.era;
  const api = {
    get mode() { return p.mode; }, get era() { return p.mode === 'creator' ? ERAS.length - 1 : p.era; }, get storyEra() { return p.era; },
    // CRIADOR: catálogo inteiro. HISTÓRIA: itens até a era atual. Ids fora do catálogo ('time_skip', prêmios) exigem unlock().
    has(id) { if (force.all || p.unlocked.includes(id)) return true; const c = UNLOCKABLE[id]; return !!c && (c.prize ? false : p.mode === 'creator' || (c.era ?? 0) <= p.era); },
    unlock(id, why = '') { if (p.unlocked.includes(id)) return false; p.unlocked.push(id); ctx.save.touch(); ctx.events.emit('unlock', { id, why }); return true; },
    setMode(m) { if (m === p.mode) return; p.mode = m; ctx.save.touch(); ctx.events.emit('mode', { mode: m }); ctx.events.emit('era', { era: api.era }); },
    setEra(e) { p.era = Math.min(ERAS.length - 1, Math.max(0, e)); ctx.save.touch(); ctx.events.emit('era', { era: api.era }); },
    // melhor equipamento liberado de um tipo: best('oven') -> { id, slot, era, n, ... } ou null
    best(slot) { return Object.entries(EQUIP).filter(([id, c]) => c.slot === slot && api.has('equip.' + id)).map(([id, c]) => ({ id, ...c })).sort((a, b) => (b.era ?? 0) - (a.era ?? 0))[0] || null; }
  };
  return api;
}
