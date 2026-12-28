// O que viaja entre estações é um ITEM: JSON puro, guardado em ctx.store. place = estação onde está.
let seq = 0;
const id = p => p + Date.now().toString(36) + (seq++).toString(36);
const mk = (kind, o, d) => ({ id: id(kind[0]), kind, place: 'left', slot: null, q: 0.8, ...d, ...o });
// disco de massa assada. r e h em unidades (1 = 10 cm)
export const makeLayer = (o = {}) => mk('layer', o, { type: 'genoise', shape: 'round', r: 1, h: 0.45, color: '#e8c585', flavor: 'vanilla', temp: 24,
  crumb: { rise: 0.8, moist: 0.7, brown: 0.45, dome: 0.15, dense: 0.2, even: 0.9, burnt: 0 }, leveled: false, ...o, });
// creme, recheio, ganache, glaçagem
export const makeCream = (o = {}) => mk('cream', o, { type: 'buttercream', color: '#fff1d8', flavor: 'vanilla', g: 400, temp: 22, visc: 0.7, air: 0.5, gloss: 0.3 });
// pasta de modelar pronta para a direita
export const makePaste = (o = {}) => mk('paste', o, { place: 'right', type: 'fondant', color: '#ffffff', g: 250, temp: 22, elastic: 0.7, dry: 0 });
// peça modelada. parts é o formato da estação direita; ctx.build.adorn(item) sabe desenhar
export const makeAdorn = (o = {}) => mk('adorn', o, { place: 'right', type: 'rose', color: '#f2a7b5', size: 0.5, dry: 1, parts: [], paint: [] });

export function createStore(ctx) {
  const list = ctx.save.data.items, { events, save } = ctx;
  const get = x => typeof x === 'string' ? list.find(i => i.id === x) : x;
  return {
    list: (kind, place) => list.filter(i => (!kind || i.kind === kind) && (!place || i.place === place)),
    get,
    add(item) { if (!list.includes(item)) list.push(item); save.touch(); events.emit('store:add', { item }); return item; },
    move(x, place, slot = null) { const item = get(x); if (!item) return null; const from = item.place; item.place = place; item.slot = slot; save.touch(); events.emit('store:move', { item, from, to: place }); return item; },
    change(x, patch) { const item = get(x); if (item) { Object.assign(item, patch); save.touch(); events.emit('store:change', { item }); } return item; },
    // tira do estoque (foi para o bolo, acabou...). Creme e pasta: passe g para gastar só uma parte.
    take(x, g) { const item = get(x), i = list.indexOf(item); if (i < 0) return null;
      if (g != null && item.g != null && item.g - g > 1) { item.g -= g; save.touch(); events.emit('store:change', { item }); return { ...structuredClone(item), g }; }
      list.splice(i, 1); save.touch(); events.emit('store:take', { item }); return item; }
  };
}
