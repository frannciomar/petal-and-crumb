import { t } from './i18n.js';
// Legenda (não é botão): ctx.say('chave' | 'texto', { sec, vars, top, head }). head: linha pequena em cima (passo, para onde ir)
// Fica embaixo, sobre o armário. Na tela larga, a bancada do bolo tem a bandeja de adornos ali: a legenda sobe para a parede.
// Uma dica dita numa área some quando o jogador vai para outra (as do alto da tela, que são avisos do jogo, continuam).
export function createCaption(ctx) {
  const el = document.getElementById('cap'), q = []; let left = 0, cur = null, st = null, age = 0;
  const high = o => !!o.top || (ctx.camera?.aspect > 1 && ctx.nav?.station === 'center' && ['bench', 'close', 'top'].includes(ctx.nav.view));
  const put = o => { const p = document.createElement('p'); p.textContent = t(o.text, o.vars); if (o.head) { const b = document.createElement('b'); b.textContent = t(o.head); el.replaceChildren(b, p); } else el.replaceChildren(p); };
  const show = o => { cur = o; left = o.sec; st = ctx.nav?.station; age = 0; put(o); el.classList.toggle('top', high(o)); el.classList.add('on'); };
  const say = (text, { sec, vars, top = false, now = true, head } = {}) => { const o = { text, vars, top, head, sec: sec ?? Math.min(9, 2 + t(text, vars).length * 0.055) }; if (cur?.text === text && !vars && cur.head === head) { left = o.sec; return; } if (now || !cur) { if (now) q.length = 0; show(o); } else q.push(o); };
  ctx.events.on('lang', () => { if (cur) put(cur); });
  const hush = () => { left = 0; q.length = 0; el.classList.remove('on'); cur = null; };
  ctx.events.on('nav:go', ({ station }) => { if (!cur) return; if (station !== st && !cur.top && age > 0.3) hush(); else el.classList.toggle('top', high(cur)); });
  return { say, get on() { return !!cur; }, get current() { return cur; }, hush, update(dt) { age += dt; if (cur && (left -= dt) <= 0) { cur = null; if (q.length) show(q.shift()); else el.classList.remove('on'); } } };
}
