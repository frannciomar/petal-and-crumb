import { t } from './i18n.js';
// Legenda (não é botão): ctx.say('chave' | 'texto', { sec, vars, top })
export function createCaption(ctx) {
  const el = document.getElementById('cap'), q = []; let left = 0, cur = null;
  const show = o => { cur = o; left = o.sec; el.textContent = t(o.text, o.vars); el.classList.toggle('top', !!o.top); el.classList.add('on'); };
  const say = (text, { sec, vars, top = false, now = true } = {}) => { const o = { text, vars, top, sec: sec ?? Math.min(9, 2 + t(text, vars).length * 0.055) }; if (cur?.text === text && !vars) { left = o.sec; return; } if (now || !cur) { if (now) q.length = 0; show(o); } else q.push(o); };
  ctx.events.on('lang', () => { if (cur) el.textContent = t(cur.text, cur.vars); });
  return { say, get on() { return !!cur; }, hush() { left = 0; q.length = 0; el.classList.remove('on'); cur = null; }, update(dt) { if (cur && (left -= dt) <= 0) { cur = null; if (q.length) show(q.shift()); else el.classList.remove('on'); } } };
}
