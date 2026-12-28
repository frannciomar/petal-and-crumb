// Treinador da modelagem: olha o que já está na tábua e diz o próximo gesto para o adorno que a receita pede.
import { ADORNS } from '../data/catalog.js';
import { classify } from './classify.js';
// cortadores e quantas peças de cada; core = precisa de miolo no pedestal
const PLAN = {
  rose: { cut: { rose: 6 }, core: 1 }, peony: { cut: { heartp: 8 }, core: 1 }, tulip: { cut: { tulip: 6 }, core: 1 }, lily: { cut: { lily: 6 }, core: 1 }, hydrangea: { cut: { four: 10 }, core: 1 }, orchid: { cut: { sepal: 3, orchidp: 2, lip: 1 }, core: 1 },
  daisy: { cut: { daisy: 1 } }, sunflower: { cut: { sun: 1 } }, blossom: { cut: { blossom: 1 } }, leaf: { cut: { leaf: 1 } }, lace: { cut: { lace: 1 } }, plaque: { cut: { plaque: 1 } }, butterfly: { cut: { wing: 2 }, join: 1 },
  bow: { say: 'bow' }, ribbon: { say: 'ribbon' }, letters: { say: 'letters' }, pearl: { say: 'pearl' }, fruit: { say: 'fruit' }, figure: { say: 'figure' }, candle: { say: 'candle' }
};
export const cuttersFor = types => types.flatMap(t => Object.keys(PLAN[t]?.cut || {}));
export function createCoach(ctx, W) {
  let last = '', t = 0, on = []; const clear = () => { on.forEach(id => ctx.things.glow(id, false)); on = []; };
  const wanted = () => { const A = ctx.job?.recipe?.build?.adorns; if (!A || ctx.job.stepDef?.id !== 'adorns.model') return null; const have = {}; for (const i of ctx.store.list('adorn')) if (i.fin || i.place !== 'right') have[i.type] = (have[i.type] || 0) + 1; return (A.find(a => (have[a.type] || 0) < a.min) || A[0]).type; };
  function next(type) {
    const P = PLAN[type] || {}, n = ctx.nm(ADORNS[type]), S = W.list.map(w => ({ w, ps: w.d.parts, one: w.d.parts.length === 1, p: w.d.parts[0] })), paste = ctx.things.get('right.paste.gumpaste') ? 'right.paste.gumpaste' : 'right.paste.any';
    if (S.some(s => classify(s.ps) === type) && !(P.core && S.some(s => s.one && P.cut[s.p.c]))) return { k: 'send', vars: { n }, glow: ['right.tray'] };
    if (P.say) return { k: P.say, glow: [paste] };
    const ped = W.onPed(); if (P.core && !ped) { const ball = S.find(s => s.one && s.p.k === 't'); return ball ? { k: 'core2', glow: ['right.stand'] } : { k: 'core', glow: [paste, 'right.stand'] }; }
    const used = id => S.reduce((a, s) => a + s.ps.filter(p => p.c === id).length, 0), fixed = id => (ped || S.find(s => s.ps.length > 1))?.[ped ? 'd' : 'w']; void fixed;
    const loose = S.filter(s => s.one && P.cut[s.p.c]), miss = Object.entries(P.cut).map(([id, q]) => [id, q - used(id)]).find(x => x[1] > 0), sheet = S.find(s => s.one && s.p.k === 's' && !s.p.c);
    if (loose.length && (P.core || (P.join && loose.length > 1)) && (!miss || loose.length >= 3)) return { k: P.join ? 'join' : 'petal', vars: { n: loose.length }, glow: P.join ? [] : ['right.stand'] };
    if (miss) { if (sheet && sheet.p.th < 0.05) return { k: 'cut', vars: { n: miss[1] }, glow: ['right.cut.' + miss[0], 'right.cutters'].filter((id, i) => ctx.things.get(id) && (!i || !ctx.things.get('right.cut.' + miss[0]))) }; const ball = S.find(s => s.one && s.p.k === 't' && !s.w.d.ped); if (!sheet && ball && (ball.p.kn ?? 1) < 0.62) return { k: 'knead' }; if (sheet || ball) return { k: 'roll', glow: ['right.roller'] }; return { k: 'sheet', glow: [paste, 'right.roller'] }; }
    return { k: P.core ? 'petal' : 'send', vars: { n: P.core ? loose.length : n }, glow: [P.core ? 'right.stand' : 'right.tray'] };
  }
  function run(force) {
    const type = ctx.nav.station === 'right' && ['bench', 'close'].includes(ctx.nav.view) && !ctx.nav.moving ? wanted() : null; if (!type) { if (last) { last = ''; clear(); } if (force && ctx.nav.station !== 'right' && ctx.store.list('paste').some(i => i.place === ctx.nav.station)) { ctx.say('right.c.bring', { sec: 7 }); return true; } return false; }
    if (!last || force) for (const id of ctx.job.stepDef.hint || []) ctx.things.glow(id, false);
    const s = next(type), key = type + s.k + (s.vars?.n ?? ''); if (key === last && !force) return true; const fresh = !last || force || !key.startsWith(last.replace(/\d+$/, '')) ; last = key; clear(); on = (s.glow || []).filter(id => ctx.things.get(id)); on.forEach(id => ctx.things.glow(id)); if (fresh || s.vars) ctx.say('right.c.' + s.k, { vars: s.vars || {}, sec: 7 }); return true;
  }
  return { run, update(dt) { if ((t += dt) < 0.6 || ctx.input.active || ctx.carry.item) return; t = 0; run(false); } };
}
