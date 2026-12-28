// Um só registro no localStorage. Cada módulo pede sua fatia: save.slice('left', { padrão }).
const KEY = 'petalcrumb.v1';
const fresh = () => ({ v: 1, lang: null, quality: 'auto', autoQ: null, sound: true, clock: { offset: 0, last: 0 }, tasks: [], items: [], cake: null, progress: {}, slices: {} });
export function loadSave({ memory = false, reset = false } = {}) {
  let data = fresh(), timer = 0;
  if (!reset) try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o?.v === 1) data = { ...data, ...o }; } catch { /* ilegível: começa do zero */ }
  const write = () => { clearTimeout(timer); timer = 0; if (memory) return; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* modo privado ou cheio */ } };
  if (reset) write();
  return {
    data,
    slice(name, def = {}) { const s = data.slices[name] ||= {}; for (const k in def) if (!(k in s)) s[k] = structuredClone(def[k]); return s; },
    touch() { if (!timer) timer = setTimeout(write, 500); },
    flush: write,
    wipe() { memory = true; clearTimeout(timer); try { localStorage.removeItem(KEY); } catch { /* nada */ } }   // seguido de location.reload()
  };
}
