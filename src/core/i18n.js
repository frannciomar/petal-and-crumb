// Idiomas. Textos: add({ chave: [pt, es, en] }). Nomes do catálogo: nm(objeto) lê objeto.n = [pt, es, en].
export const LANGS = ['pt', 'es', 'en'];
const dict = {}; let li = 0;
export const add = o => Object.assign(dict, o);
export const getLang = () => LANGS[li];
export const setLang = l => { li = Math.max(0, LANGS.indexOf(l)); if (globalThis.document) document.documentElement.lang = ['pt-BR', 'es', 'en'][li]; };
export const detectLang = () => { const l = (globalThis.navigator?.language || 'pt').slice(0, 2); return LANGS.includes(l) ? l : 'en'; };
export const pick = a => Array.isArray(a) ? a[li] ?? a[0] : a;
export const nm = o => pick(o?.n) ?? '';
export const t = (k, v) => { let s = k in dict ? pick(dict[k]) : k; if (v) for (const i in v) s = s.replaceAll(`{${i}}`, v[i]); return s; };
export const keys = () => dict;
