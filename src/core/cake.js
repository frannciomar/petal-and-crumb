// Modelo do bolo: JSON puro. Coordenadas relativas ao centro da base do bolo (giram junto com o prato).
// Quem muda chama ctx.cake.touch(motivo): salva e emite 'cake:change'.
let seq = 0;
export const newCake = (o = {}) => ({ v: 1, id: 'k' + Date.now().toString(36) + (seq++).toString(36), name: '', recipeId: null, board: { shape: 'round', r: 1.5, style: 'white' },
  tiers: [], piping: [], adorns: [], sprinkles: [], temp: 22, score: null, done: false, ...o });
export const newTier = (o = {}) => ({ shape: 'round', r: 1, layers: [], coat: null, glaze: null, dowels: false, ...o });
/* tier.layers[i] = { item: <layer>, h: altura atual, soak: 0..1, off: [dx,dz], fill: null | { type, color, flavor, th, even } }   fill = recheio ACIMA desta camada
   tier.coat  = { type, color, th, smooth 0..1, cover 0..1, texture: 'smooth'|'rustic'|'comb'|'ruffle', stage: 'crumb'|'final' }
   tier.glaze = { type, colors: [hex...], cover, temp, drips: [{ a: ângulo, len, w }] }
   piping[i]  = { nozzle, type, color, size, tier, pts: [[x,y,z]...], press: [0..1...] }
   adorns[i]  = { item: <adorn>, pos: [x,y,z], quat: [x,y,z,w], scale }
   sprinkles[i] = { type, color, pts: [[x,y,z,nx,ny,nz]...] } */
export const tierHeight = t => t.layers.reduce((s, l) => s + l.h + (l.fill?.th || 0), 0) + (t.coat?.th || 0) + (t.glaze ? 0.03 : 0);
export const tierBase = (cake, i) => cake.tiers.slice(0, i).reduce((s, t) => s + tierHeight(t), 0);
export const cakeHeight = cake => tierBase(cake, cake.tiers.length);
export const tierRadius = t => t.r + (t.coat?.th || 0) + (t.glaze ? 0.03 : 0);

export function createCake(ctx) {
  const d = ctx.save.data; d.cake ||= newCake();
  const undo = [];
  const api = {
    get data() { return d.cake; },
    touch(reason = 'edit', info = {}) { ctx.save.touch(); ctx.events.emit('cake:change', { reason, cake: d.cake, ...info }); },
    set(cake, reason = 'load') { d.cake = cake; undo.length = 0; api.touch(reason); },
    reset(o) { api.set(newCake(o), 'new'); },
    checkpoint() { undo.push(JSON.stringify(d.cake)); if (undo.length > 12) undo.shift(); },    // chame ANTES de cada ação
    undo() { const s = undo.pop(); if (!s) return false; d.cake = JSON.parse(s); api.touch('undo'); return true; },
    get canUndo() { return undo.length > 0; }
  };
  return api;
}
