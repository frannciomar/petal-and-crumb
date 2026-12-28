import * as THREE from 'three';
import { INGREDIENTS } from '../data/catalog.js';
// Ajudas comuns de uso.
// ctx.aim: marcas de mira sobre a cena (não recebem toque). Cada `key` guarda uma marca; chame de novo para mover.
//   ctx.aim.ring('chave', { station, at: [x, y, z] local, r, ok })        círculo de destino. ok: true verde | false vermelho | ausente dourado
//   ctx.aim.outline('chave', { station, points: [[x, z], ...] local, y, ok })  contorno fechado (ex.: onde o cortador vai cortar)
//   ctx.aim.shadow('chave', { station, at, r })                            sombra de pouso
//   ctx.aim.hide('chave')  ou  ctx.aim.hide() para tudo
// ctx.tag: nome do objeto. Aparece sozinho ao segurar (dedo) ou parar o mouse em cima. Fonte: `name` no input.add ('texto' | () => texto) ou o id em ctx.things.
//   ctx.tag.show(texto, px, py, seg) / ctx.tag.hide()
const COL = { t: '#8df0a0', f: '#ff7a6b', n: '#ffd57a' };
export function createHelp(ctx) {
  const marks = new Map(), v = new THREE.Vector3(), mk = f => { const c = document.createElement('canvas'); c.width = c.height = 128; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }; let texR = null, texS = null, t = 0;
  const ringTex = () => texR ||= mk(g => { const k = g.createRadialGradient(64, 64, 20, 64, 64, 62); k.addColorStop(0, 'rgba(255,255,255,.05)'); k.addColorStop(0.84, 'rgba(255,255,255,.2)'); k.addColorStop(0.87, 'rgba(255,255,255,1)'); k.addColorStop(0.95, 'rgba(255,255,255,1)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); }), shTex = () => texS ||= mk(g => { const k = g.createRadialGradient(64, 64, 4, 64, 64, 62); k.addColorStop(0, 'rgba(20,10,5,.6)'); k.addColorStop(0.6, 'rgba(20,10,5,.3)'); k.addColorStop(1, 'rgba(20,10,5,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); });
  const mat = (o, M = THREE.MeshBasicMaterial) => new M({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, ...o }), quad = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  function get(key, kind) { let m = marks.get(key); if (m && m.userData.kind !== kind) { api.hide(key); m = null; } if (!m) { m = kind === 'outline' ? new THREE.Mesh(new THREE.BufferGeometry(), mat({ side: THREE.DoubleSide })) : new THREE.Mesh(quad, mat({ map: kind === 'ring' ? ringTex() : shTex() })); m.userData.kind = kind; m.renderOrder = kind === 'shadow' ? 44 : 46; m.frustumCulled = false; m.raycast = () => {}; m.castShadow = false; ctx.scene.add(m); marks.set(key, m); } return m; }
  const paint = (m, ok) => m.material.color.set(COL[ok === true ? 't' : ok === false ? 'f' : 'n']), put = (m, st, a) => m.position.copy(ctx.nav.toWorld(v.set(...a), st || ctx.nav.station));
  const api = {
    ring(key, { station, at, r = 0.6, ok } = {}) { const m = get(key, 'ring'); put(m, station, at); m.userData.r = r; m.scale.setScalar(r); paint(m, ok); return m; },
    shadow(key, { station, at, r = 0.6 } = {}) { const m = get(key, 'shadow'); put(m, station, at); m.scale.setScalar(r); return m; },
    outline(key, { station, points, y = 0.03, ok, width = 0.035 } = {}) {
      const m = get(key, 'outline'), n = points.length; if (n < 3) { api.hide(key); return null; } put(m, station, [0, y, 0]); paint(m, ok); let a = m.geometry.attributes.position; if (a?.count !== n * 2) { m.geometry.dispose(); m.geometry = new THREE.BufferGeometry(); m.geometry.setAttribute('position', a = new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const I = []; for (let i = 0; i < n; i++) { const p = i * 2, q = (i + 1) % n * 2; I.push(p, q, p + 1, p + 1, q, q + 1); } m.geometry.setIndex(I); }
      for (let i = 0; i < n; i++) { const A = points[(i + n - 1) % n], B = points[i], C = points[(i + 1) % n], dx = C[0] - A[0], dz = C[1] - A[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * width, nz = dx / l * width; a.setXYZ(i * 2, B[0] - nx, 0, B[1] - nz); a.setXYZ(i * 2 + 1, B[0] + nx, 0, B[1] + nz); } a.needsUpdate = true; return m;
    },
    hide(key) { for (const k of key == null ? [...marks.keys()] : [key]) { const m = marks.get(k); if (!m) continue; m.removeFromParent(); m.material.dispose(); if (m.userData.kind === 'outline') m.geometry.dispose(); marks.delete(k); } }
  };
  // etiqueta de nome
  const el = document.createElement('div'); el.id = 'tag'; document.getElementById('ui').append(el); let left = 0;
  const tag = { show(text, px, py, sec = 1.6) { if (!text || ctx.menu?.isOpen) return; el.textContent = text; el.classList.add('on'); const W = ctx.stage.size.w, w = el.offsetWidth; el.style.left = Math.max(8, Math.min(W - w - 8, px - w / 2)) + 'px'; el.style.top = Math.max(8, py - 74) + 'px'; left = sec; }, hide() { left = 0; el.classList.remove('on'); } };
  function nameOf(it) {
    if (!it) return ''; if (it.name) return typeof it.name === 'function' ? it.name() : ctx.t(it.name); let id = null; const up = (a, b) => { for (; a; a = a.parent) if (a === b) return true; return false; };
    for (const k of ctx.things.ids()) { const o = ctx.things.get(k); if (o === it.object) { id = k; break; } if (!id && o?.parent && (up(o, it.object) || up(it.object, o))) id = k; } if (!id) return '';
    if (id.startsWith('ing.')) { const g = INGREDIENTS[id.slice(4)]; return g ? ctx.nm(g) : ''; } const s = ctx.t('name.' + id); return s === 'name.' + id ? '' : s;
  }
  ctx.events.on('input:hold', e => tag.show(nameOf(e.item), e.px, e.py, 1.8)); ctx.events.on('input:hover', e => { e.item ? tag.show(nameOf(e.item), e.px, e.py, 2.4) : tag.hide(); }); ctx.events.on('input:up', () => { left = Math.min(left, 0.5); }); for (const n of ['nav:go', 'carry:start', 'menu:open']) ctx.events.on(n, tag.hide);
  return { aim: api, tag, nameOf, update(dt) { t += dt; const k = 1 + Math.sin(t * 5) * 0.035; for (const m of marks.values()) if (m.userData.kind === 'ring') m.scale.setScalar(m.userData.r * k); if (left > 0 && (left -= dt) <= 0) tag.hide(); } };
}
