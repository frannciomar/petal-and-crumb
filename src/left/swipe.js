// Atalho de olhar: um aparelho visto de longe não faz nada além de levar o olhar até ele quando tocado; arrastar por cima dele continua sendo viajar.
export function guide(L, parent, geo, at, from, to) {
  const { ctx } = L, p = ctx.input.proxy(geo, parent); p.position.set(...at);
  return ctx.input.add(p, { station: 'left', view: from, priority: -2, cursor: 'pointer', onMove(e) { if (e.dist > 9) ctx.input.travel(e); }, onTap() { ctx.nav.go('left', to); ctx.audio.play('tap', { vol: 0.4 }); } });
}
