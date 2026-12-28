// Barramento de eventos. on() devolve a função que cancela. '*' recebe tudo: f(nome, dados).
export function createEvents() {
  const map = new Map();
  const run = (n, f, a) => { try { f(...a); } catch (e) { console.error('[evento]', n, e); } };
  return {
    on(n, f) { (map.get(n) || map.set(n, new Set()).get(n)).add(f); return () => map.get(n)?.delete(f); },
    once(n, f) { const off = this.on(n, d => { off(); f(d); }); return off; },
    emit(n, d = {}) { for (const f of [...(map.get(n) || [])]) run(n, f, [d]); for (const f of [...(map.get('*') || [])]) run(n, f, [n, d]); }
  };
}
