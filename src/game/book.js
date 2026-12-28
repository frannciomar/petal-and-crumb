// O livro de receitas: um só objeto que descansa fechado na bancada, voa até a frente e abre. As páginas dobram de verdade.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as A from './art.js';
import { TABS } from './pages.js';
import { COVERS } from './goals.js';
const PWU = 4.6, PHU = PWU * A.PH / A.PW, HX = PWU / 2, REST = 0.33, LEAN = -0.13, TILT = -56 * Math.PI / 180, SEG = 22, THICK = 0.42, VW = ['book', 'decor'], clamp = THREE.MathUtils.clamp, ease = x => x * x * (3 - 2 * x);
export function createBook(ctx, st, pages, on) {
  const S = ctx.stations.center, AN = ctx.ANCHORS.center, M = ctx.mats, book = new THREE.Group(); book.name = 'book'; S.add(book);
  const mesh = (geo, m, x, y, z, p, sh = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = sh; p.add(o); return o; };
  // origem = centro da página direita, na superfície; lombada em x = -HX
  const leather = M.make({ color: COVERS[st.cover] || COVERS.wine, roughness: 0.52, bumpMap: M.tex.plaster('#ffffff').bump, bumpScale: 1.2 }), block = M.paper({ color: '#e6d4b0' }), gold = M.gold({ roughness: 0.35 });
  const cw = PWU + 0.16, ch = PHU + 0.2; mesh(new RoundedBoxGeometry(cw, ch, 0.09, 2, 0.04), leather, 0.05, 0, -THICK - 0.05, book); mesh(new THREE.BoxGeometry(PWU, PHU, THICK - 0.02), block, 0, 0, -THICK / 2 - 0.012, book);
  mesh(new THREE.CylinderGeometry(THICK / 2 + 0.06, THICK / 2 + 0.06, ch, 14, 1, false, Math.PI, Math.PI), leather, -HX, 0, -THICK / 2, book);
  const left = new THREE.Group(); left.position.set(-HX, 0, 0.004); book.add(left); mesh(new RoundedBoxGeometry(cw, ch, 0.09, 2, 0.04), leather, -HX - 0.05, 0, -0.17, left); mesh(new THREE.BoxGeometry(PWU, PHU, 0.12), block, -HX, 0, -0.066, left);
  // capa: verso da metade esquerda, visto quando o livro está fechado
  let logo = null; const cover = ctx.sign({ w: 512, h: 720, width: 4.5, material: M.make({ transparent: true, roughness: 0.4, metalness: 0.35 }), draw(g, w, h) { drawCover(g, w, h); } }); cover.mesh.rotation.y = Math.PI; cover.mesh.position.set(-HX - 0.05, 0, -0.219); cover.mesh.raycast = () => {}; left.add(cover.mesh);
  function drawCover(g, w, h) { g.strokeStyle = g.fillStyle = '#eec472'; g.lineWidth = 7; g.strokeRect(34, 34, w - 68, h - 68); g.lineWidth = 2; g.strokeRect(50, 50, w - 100, h - 100); g.textAlign = 'center'; if (logo) { const k = Math.min(400 / logo.width, 330 / logo.height); g.drawImage(logo, w / 2 - logo.width * k / 2, 290 - logo.height * k / 2, logo.width * k, logo.height * k); } else { g.font = `92px ${A.SERIF}`; g.fillText('PETAL', w / 2, 250); g.font = `italic 78px ${A.SERIF}`; g.fillText('&', w / 2, 335); g.font = `92px ${A.SERIF}`; g.fillText('CRUMB', w / 2, 430); } A.icon(g, 'flower', w / 2, 540, 44, '#eec472'); g.font = `30px ${A.SERIF}`; g.fillText(ctx.BUILD, w / 2, 642); }
  ctx.image('logo.png').then(i => { if (i) { logo = i; cover.redraw(); } }); ctx.imageTexture('book-cover.jpg').then(t => { if (t) { leather.map = t; leather.needsUpdate = true; tint(); } }); ctx.image('book-paper.jpg').then(i => { if (i) { A.setPaper(i); redraw(); } });
  // com a arte do couro, a capa escolhida vira um banho de cor
  function tint() { leather.color.set(!leather.map ? COVERS[st.cover] || COVERS.wine : st.cover === 'wine' ? '#ffffff' : A.shade(COVERS[st.cover], 0.35)); }
  // superfícies desenhadas
  const res = ctx.settings.quality === 'low' ? 1 : 1.4, surf = () => { const c = document.createElement('canvas'); c.width = A.PW * res; c.height = A.PH * res; const g = c.getContext('2d'); g.scale(res, res); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.MeshStandardMaterial({ map: t, color: '#d6d0c6', roughness: 1, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.1 }); return { g, t, m }; };
  const s = { right: surf(), left: surf(), front: surf(), back: surf() }, pg = new THREE.PlaneGeometry(PWU, PHU), right = mesh(pg, s.right.m, 0, 0, 0.002, book); mesh(pg, s.left.m, -HX, 0, 0.002, left).castShadow = false; right.castShadow = false;
  // folha que vira
  const geoF = new THREE.PlaneGeometry(PWU, PHU, SEG, 1), geoB = new THREE.BufferGeometry(); geoB.setIndex(geoF.index); geoB.setAttribute('position', geoF.attributes.position); const nB = geoF.attributes.normal.clone(), uvB = geoF.attributes.uv.clone(); for (let i = 0; i < uvB.count; i++) uvB.setX(i, 1 - uvB.getX(i)); geoB.setAttribute('normal', nB); geoB.setAttribute('uv', uvB); s.back.m.side = THREE.BackSide;
  const sheet = new THREE.Group(); sheet.add(new THREE.Mesh(geoF, s.front.m), new THREE.Mesh(geoB, s.back.m)); sheet.children.forEach(m => { m.frustumCulled = false; m.raycast = () => {}; }); sheet.children[0].castShadow = true; sheet.visible = false; book.add(sheet);
  function bend(p) { // p: 0 deitada à direita .. 1 deitada à esquerda
    const P = geoF.attributes.position, N = geoF.attributes.normal, phi = p * Math.PI, lag = Math.sin(phi) * 1.15; let x = -HX, z = 0.012 + Math.sin(phi) * 0.01;
    for (let i = 0; i <= SEG; i++) { const u = i / SEG, a = phi - lag * (u - 0.25) * (p < 0.5 ? 1 : 0.8); if (i) { x += Math.cos(a) * PWU / SEG; z += Math.sin(a) * PWU / SEG; } const zz = Math.max(0.01, z); for (const r of [i, i + SEG + 1]) { P.setXYZ(r, x, P.getY(r), zz); N.setXYZ(r, -Math.sin(a), 0, Math.cos(a)); nB.setXYZ(r, -Math.sin(a), 0, Math.cos(a)); } } P.needsUpdate = N.needsUpdate = nB.needsUpdate = true;
  }
  // abas no topo: índice sem botão
  const tabs = TABS.map(([id, ic], i) => { const w = 0.61, c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = ['#8c3b35', '#8a6a33', '#55734f', '#a0623a', '#46617a', '#a34f6c', '#6b5570'][i]; g.beginPath(); g.roundRect(4, 4, 120, 150, 26); g.fill(); A.icon(g, ic, 64, 58, 36, '#fff0d2'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = mesh(new THREE.PlaneGeometry(w, 0.62), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.8, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.18 }), -HX + 0.36 + i * 0.648, PHU / 2 + 0.24, -0.02, book, false); m.userData.y = m.position.y;
    ctx.input.add(m, { station: 'center', view: VW, priority: 2, cursor: 'pointer', onTap() { if (state === 'open') api.go(id); } }); return m; });
  // marcador de página com o andamento da receita, visível com o livro fechado
  const tag = ctx.sign({ w: 160, h: 224, width: 1.7, draw(g, w, h) { const j = ctx.job; if (!j) return; g.fillStyle = '#fbf3df'; g.fillRect(6, 6, w - 12, h - 12); g.strokeStyle = A.GOLD; g.lineWidth = 4; g.strokeRect(12, 12, w - 24, h - 24); g.textAlign = 'center'; g.fillStyle = A.RED; g.font = `58px ${A.SERIF}`; g.fillText(`${j.doneCount}`, w / 2, 76); g.fillStyle = A.SOFT; g.font = `36px ${A.SERIF}`; g.fillText(`/${j.total}`, w / 2, 116); const d = { left: -1, center: 0, right: 1 }[j.stepDef.station]; g.strokeStyle = A.INK; g.lineWidth = 9; g.lineCap = 'round'; if (j.waiting) A.icon(g, 'glass', w / 2, 168, 28); else if (d) { g.beginPath(); g.moveTo(w / 2 - 34 * d, 168); g.lineTo(w / 2 + 34 * d, 168); g.moveTo(w / 2 + 12 * d, 146); g.lineTo(w / 2 + 34 * d, 168); g.lineTo(w / 2 + 12 * d, 190); g.stroke(); } else { g.beginPath(); g.arc(w / 2, 168, 14, 0, 7); g.stroke(); } } }); tag.mesh.position.set(1.35, -2.3, 0.262); tag.mesh.rotation.z = 0.07; tag.mesh.raycast = () => {}; tag.mesh.visible = false; book.add(tag.mesh);
  let state = 'rest', k = 0, list = [], idx = st.page || 0, extra = null, turn = null, keep = null, press = null;
  const rest = { p: new THREE.Vector3(AN.book[0], AN.book[1] + 0.12 + ch / 2 * REST, AN.book[2]), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(LEAN, 0, 0)) }, openP = new THREE.Vector3(...AN.bookOpen).add(new THREE.Vector3(0.06, -0.16, 0.1)), openQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(TILT, 0, 0));
  function pose() { const f = ease(clamp(k / 0.65, 0, 1)), o = ease(clamp((k - 0.35) / 0.65, 0, 1)); book.position.lerpVectors(rest.p, openP, f); book.position.x = rest.p.x + (openP.x - rest.p.x) * f ** 2.5; book.position.y += Math.sin(f ** 1.3 * Math.PI) * 2.5; /* sai pelo lado, passa por cima do bolo e por baixo da prateleira */ book.quaternion.slerpQuaternions(rest.q, openQ, f); book.scale.setScalar(REST + (1 - REST) * f * f); left.rotation.y = Math.PI * (1 - o); tag.mesh.visible = k < 0.4 && !!ctx.job; for (const t of tabs) t.visible = k > 0.7; }
  const flush = (...n) => n.forEach(x => { s[x].t.needsUpdate = true; }), dR = (x, i) => pages.paint(s[x].g, list[i], i, list.length), dL = (x, i) => pages.paintLeft(s[x].g, list[i]);
  function rebuild() { list = pages.build(extra); idx = clamp(idx, 0, list.length - 1); }
  function redraw() { if (state === 'rest') return; endTurn(); rebuild(); dR('right', idx); dL('left', idx); flush('right', 'left'); }
  function endTurn() { if (!turn) return; const T = turn; turn = null; sheet.visible = false; if (T.target === T.fin) { idx = T.to; st.page = extra ? 0 : idx; } dR('right', idx); dL('left', idx); flush('right', 'left'); }
  // vira para a página `to`; com `hold`, a folha segue o dedo
  function flip(to, hold = false) {
    if (to === idx || !list[to] || turn) return false; const fwd = to > idx; turn = { to, fwd, p: fwd ? 0 : 1, fin: fwd ? 1 : 0, target: fwd ? 1 : 0, hold, v: 0 }; ctx.audio.play('page', { pitch: 0.92 + Math.random() * 0.16 });
    if (fwd) { dR('front', idx); dL('back', to); dR('right', to); } else { dR('front', to); dL('back', idx); dL('left', to); } flush('front', 'back', fwd ? 'right' : 'left'); bend(turn.p); sheet.visible = true; mark(); return true;
  }
  const mark = () => { const sec = list[turn ? turn.to : idx]?.sec; if (state === 'open') { const v = sec === 'kitchen' ? 'decor' : 'book'; if (ctx.nav.view !== v) ctx.nav.go('center', v); } tabs.forEach((m, i) => { m.position.y = m.userData.y + (TABS[i][0] === sec || (sec === 'recipe' && TABS[i][0] === 'recipes') ? 0.09 : 0); }); };
  const HR = right; ctx.input.add(HR, { station: 'center', view: VW, plane: 'camera', cursor: 'pointer',
    onDown(e) { if (state !== 'open') return false; press = { x: e.px, y: e.py, uv: e.hit?.uv?.clone(), drag: 0 }; },
    onMove(e) { if (!press) return; const dx = e.px - press.x, w = pageW(); if (!press.drag && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(e.py - press.y)) { press.drag = dx < 0 ? 1 : -1; if (turn) endTurn(); press.live = flip(idx + press.drag, true); } if (press.live && turn?.hold) turn.target = turn.fwd ? clamp(-dx / w, 0, 0.98) : clamp(1 - dx / w, 0.02, 1); },
    onUp(e) { const P = press; press = null; if (!P) return; if (P.live && turn?.hold) { const dx = e.px - P.x, go = Math.abs(dx) > pageW() * 0.28 || (P.drag > 0 ? e.vx < -300 : e.vx > 300); turn.hold = false; turn.target = go ? turn.fin : 1 - turn.fin; return; } if (e.tap && P.uv && !turn) touch(P.uv); else if (!P.drag && e.py - P.y > 110) api.close(); } });
  // página da esquerda (tela larga): toque volta uma página
  ctx.input.add(left, { station: 'center', view: VW, cursor: 'pointer', onTap() { if (state === 'open') flip(idx - 1); } });
  const pageW = () => { const a = ctx.input.screen(book.localToWorld(new THREE.Vector3(-HX, 0, 0))), b = ctx.input.screen(book.localToWorld(new THREE.Vector3(HX, 0, 0))); return Math.max(120, Math.abs(b.x - a.x)); };
  function touch(uv) { const x = uv.x * A.PW, y = (1 - uv.y) * A.PH, h = list[idx].hits.find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (h) { const { g } = s.right; g.fillStyle = 'rgba(181,131,44,.28)'; g.fillRect(h.x, h.y, h.w, h.h); flush('right'); ctx.audio.play('tap'); keep = { t: 0.12, fn: h.fn }; } else if (x > A.PW * 0.86) flip(idx + 1); else if (x < A.PW * 0.1) flip(idx - 1); }
  // tocar no fechado abre; tocar fora do aberto fecha
  const hitBox = ctx.input.proxy(new THREE.BoxGeometry(cw + 0.3, ch + 0.3, 0.9), book); ctx.input.add(hitBox, { station: 'center', view: 'bench', cursor: 'pointer', onTap() { api.open(); } });
  ctx.events.on('input:empty', () => { if (state === 'open') api.close(); }); ctx.events.on('input:key', ({ key }) => { if (key === 'escape' && state === 'open') api.close(); else if ((key === 'enter' || key === 'b') && state === 'rest' && !ctx.carry.item) api.open(); });
  addEventListener('keydown', e => { if (state === 'open' && !turn && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) flip(idx + (e.key === 'ArrowRight' ? 1 : -1)); });
  ctx.events.on('nav:go', ({ station, view }) => { if (state === 'open' && !(station === 'center' && VW.includes(view))) api.close(true); }); for (const n of ['lang', 'mode', 'era']) ctx.events.on(n, () => { redraw(); mark(); }); ctx.events.on('job:step', () => { tag.redraw(); }); ctx.events.on('job:tick', () => tag.redraw()); ctx.events.on('job:stop', () => tag.redraw());
  ctx.things.set('book', hitBox);
  const api = {
    group: book, get state() { return state; }, get isOpen() { return state === 'open'; }, redraw, get section() { return list[idx]?.sec; },
    open(where) { if (state !== 'rest') { if (where) api.go(where); return; } state = 'open'; ctx.caption.hush(); ctx.nav.go('center', 'book'); ctx.nav.lock(true); ctx.things.clear(); ctx.audio.play('page'); rebuild(); if (where) idx = find(where); dR('right', idx); dL('left', idx); flush('right', 'left'); mark(); on.open?.(); },
    close(gone = false) { if (state !== 'open') return; endTurn(); state = 'rest'; ctx.nav.lock(false); ctx.audio.play('putdown'); if (!gone) ctx.nav.go('center', 'bench'); tag.redraw(); if (extra?.kind === 'result') { extra = null; idx = 0; st.page = 0; } on.close?.(); },
    go(where, inst) { endTurn(); const i = find(where); if (i === idx) redraw(); else if (!flip(i)) redraw(); },
    // abre uma folha extra (receita ou veredito) depois da seção `after`
    show(kind, arg, after) { endTurn(); const from = list[idx]; extra = { kind, arg, after, from: from?.sec }; const old = idx; rebuild(); const i = list.findIndex(p => p.sec === kind); if (state !== 'open') { idx = i; api.open(); idx = i; redraw(); mark(); return; } const at = list.findIndex(p => p.sec === from?.sec); if (at >= 0 && from.sec !== kind) idx = Math.min(old, i - 1 < 0 ? old : old < i ? old : at); idx = clamp(idx, 0, list.length - 1); if (idx === i) redraw(); else flip(i); },
    drop() { extra = null; }, setCover(c) { st.cover = c; tint(); },
    update(dt) {
      const goal = state === 'open' ? 1 : 0; if (k !== goal) { k = goal > k ? Math.min(1, k + dt / 0.85) : Math.max(0, k - dt / 0.6); pose(); }
      if (keep && (keep.t -= dt) <= 0) { const f = keep.fn; keep = null; f(); }
      if (turn) { const T = turn; if (T.hold) T.p += (T.target - T.p) * Math.min(1, dt * 18); else { const d = Math.sign(T.target - T.p); T.v = Math.min(3.4, T.v + dt * 9); T.p += d * Math.max(0.5, T.v) * dt; if (d === 0 || (T.target - T.p) * d <= 0) { T.p = T.target; endTurn(); mark(); return; } } bend(T.p); }
    }
  };
  function find(w) { if (typeof w === 'number') return clamp(w, 0, list.length - 1); const [sec, sub] = [].concat(w); let i = list.findIndex(p => p.sec === sec && (sub == null || p.era === sub)); return Math.max(0, i); }
  pose(); return api;
}
