import * as THREE from 'three';
// Submenu flutuante, com ícones, para tudo que tem mais de uma opção.
// ctx.menu.open({ at, title, items: [{ id, label, icon, color, selected, locked, hint }], onPick(id), onClose })
//   at: Object3D (abre perto dele na tela) ou { x, y } em pixels do canvas.
//   icon: (g, s) => desenha num quadrado de 0 a s (canvas 2D já limpo). Sem icon, usa a amostra de `color`; sem os dois, só o texto.
//   hint: linha pequena sob o nome; em item trancado, é o que aparece ao tocar nele.
//   onPick: o menu fecha depois; se devolver false, continua aberto (use ctx.menu.select(id) para marcar outro).
//   onClose: chamado sempre que o menu fecha, por escolha ou não.
// Fecha com toque fora, Esc, troca de vista ou de área. Enquanto está aberto, a cena não recebe gestos.
export function createMenu(ctx) {
  const ui = document.getElementById('ui'), veil = document.createElement('div'); veil.id = 'menu'; veil.hidden = true; veil.innerHTML = '<div class="m" role="dialog" aria-modal="true" tabindex="-1"><div class="mt"></div><div class="mg" role="listbox"></div><div class="mh" aria-live="polite"></div></div><i class="ma"></i>'; ui.append(veil);
  const [box, tail] = veil.children, [head, grid, foot] = box.children, wp = new THREE.Vector3(), bb = new THREE.Box3(), corner = new THREE.Vector3(); let cur = null, born = 0, wasOn = true, back = null;
  const lum = c => { const k = new THREE.Color(c); return k.r * 0.2126 + k.g * 0.7152 + k.b * 0.0722; };
  function anchor(at) {
    const W = ctx.stage.size.w, H = ctx.stage.size.h; if (!at) return { x: W / 2, y: H / 2, r: 0 };
    if (!at.isObject3D) return { x: at.x, y: at.y, r: 14 };
    at.updateWorldMatrix(true, true); bb.setFromObject(at); if (bb.isEmpty()) { const s = ctx.input.screen(at.getWorldPosition(wp)); return { x: s.x, y: s.y, r: 24 }; }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { const s = ctx.input.screen(corner.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z)); x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); y0 = Math.min(y0, s.y); y1 = Math.max(y1, s.y); }
    return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: Math.min(H * 0.22, (y1 - y0) / 2) };
  }
  function place() {
    const W = ctx.stage.size.w, H = ctx.stage.size.h, n = cur.items.length, words = cur.items.some(i => !i.icon && !i.color), cw = words ? 132 : 82, fit = Math.max(1, Math.floor((Math.min(W - 24, 560) - 20) / cw)), cols = Math.min(fit, n <= 4 ? n : n <= 8 ? Math.min(4, Math.ceil(n / 2)) : W > H ? 6 : 4);
    grid.style.gridTemplateColumns = `repeat(${Math.max(1, cols)}, minmax(${cw - 8}px, 1fr))`; box.style.maxHeight = Math.min(H - 32, Math.max(230, H * 0.56)) + 'px'; box.style.left = box.style.top = '0px'; shrink();
    const a = anchor(cur.at), w = box.offsetWidth, h = box.offsetHeight, gap = 14, up = a.y - a.r - gap - h >= 12, down = a.y + a.r + gap + h <= H - 12; let y = up ? a.y - a.r - gap - h : down ? a.y + a.r + gap : a.y - h / 2; y = Math.max(12, Math.min(H - h - 12, y)); const x = Math.max(12, Math.min(W - w - 12, a.x - w / 2));
    box.style.left = x + 'px'; box.style.top = y + 'px'; tail.hidden = !(up || down); tail.style.left = Math.max(x + 24, Math.min(x + w - 24, a.x)) + 'px'; tail.style.top = (up ? y + h : y) + 'px'; box.style.transformOrigin = `${a.x - x}px ${up ? h : down ? 0 : h / 2}px`;
  }
  // nome comprido encolhe até a palavra maior caber; nunca parte uma palavra no meio à toa
  const ruler = document.createElement('canvas').getContext('2d'); ruler.font = "14px Georgia,'Times New Roman',serif";
  function shrink() { for (const b of grid.children) { const t = b.querySelector('span'); if (!t) continue; const w = Math.max(...t.textContent.split(/[ -]/).map(s => ruler.measureText(s).width)), room = b.clientWidth - 6; t.style.fontSize = w > room ? Math.max(11, Math.floor(14 * room / w * 2) / 2) + 'px' : ''; } }
  const mark = () => [...grid.children].forEach((b, i) => { const on = !!cur.items[i].selected; b.classList.toggle('sel', on); b.setAttribute('aria-selected', on); });
  function item(o) {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'option'); b.dataset.id = o.id; if (o.locked) { b.classList.add('lock'); b.setAttribute('aria-disabled', 'true'); }
    if (o.icon) { const s = 44, k = Math.min(3, globalThis.devicePixelRatio || 1), c = document.createElement('canvas'); c.width = c.height = s * k; c.style.width = c.style.height = s + 'px'; const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = g.strokeStyle = o.color || '#5b3a2a'; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; try { o.icon(g, s); } catch (e) { console.error('[menu] ícone', o.id, e); } b.append(c); }
    else if (o.color) { const d = document.createElement('i'); d.className = 'sw'; d.style.background = o.color; b.append(d); }
    if (o.label) { const t = document.createElement('span'); t.textContent = o.label.replace(/(\d) (?=(cm|g|°C|min)\b)/g, '$1\u00a0'); b.append(t); } if (o.hint && !o.locked) { const t = document.createElement('small'); t.textContent = o.hint; b.append(t); }
    b.onclick = () => { if (performance.now() - born < 140) return; if (o.locked) { foot.textContent = o.hint || ''; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); ctx.audio?.play('error', { vol: 0.5 }); return; }
      const me = cur; ctx.audio?.play('tap'); ctx.buzz?.(8); let r; try { r = me.onPick?.(o.id); } catch (e) { console.error('[menu]', e); } if (cur === me && r !== false) close(); }; return b;
  }
  function close() {
    if (!cur) return; const c = cur; cur = null; ctx.input.enabled = wasOn; veil.classList.remove('on'); veil.hidden = true; back?.focus?.({ preventScroll: true }); try { c.onClose?.(); } catch (e) { console.error('[menu]', e); }
    ctx.events.emit('menu:close', {});
  }
  const api = {
    get isOpen() { return !!cur; }, close,
    select(id) { if (!cur) return; for (const i of cur.items) i.selected = i.id === id; mark(); },
    open({ at, title = '', items = [], onPick, onClose } = {}) {
      if (cur) close(); if (!items.length) return false; back = document.activeElement; cur = { at, items: items.map(i => ({ ...i })), onPick, onClose }; wasOn = ctx.input.enabled; ctx.input.enabled = false; ctx.caption?.hush(); ctx.events.emit('menu:open', { title });
      const ac = ctx.theme.color('accent', '#9c3b32'); veil.style.setProperty('--ac', lum(ac) > 0.42 ? '#8a5a3a' : ac); veil.style.setProperty('--tx', ctx.theme.color('textile', '#ecd9b8'));
      head.textContent = title; head.hidden = !title; box.setAttribute('aria-label', title); foot.textContent = ''; grid.replaceChildren(...cur.items.map(item)); mark(); grid.scrollTop = 0; veil.hidden = false; place(); born = performance.now(); void box.offsetWidth; veil.classList.add('on'); ctx.audio?.play('pickup', { vol: 0.5 });
      box.focus({ preventScroll: true }); (grid.querySelector('.sel') || grid.firstElementChild).scrollIntoView({ block: 'nearest' }); return true;
    }
  };
  veil.addEventListener('pointerdown', e => { if (!box.contains(e.target)) { e.preventDefault(); if (performance.now() - born > 140) close(); } }); veil.addEventListener('contextmenu', e => e.preventDefault()); veil.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  addEventListener('keydown', e => { if (!cur) return; const l = [...grid.children], i = l.indexOf(document.activeElement), cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length, d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]; e.stopImmediatePropagation(); if (e.key === 'Escape') close(); else if (d) { e.preventDefault(); (i < 0 ? grid.querySelector('.sel') || l[0] : l[Math.max(0, Math.min(l.length - 1, i + d))]).focus(); } }, true);
  ctx.events.on('nav:go', close); ctx.events.on('resize', () => { if (cur) place(); }); ctx.events.on('lang', close); return api;
}
