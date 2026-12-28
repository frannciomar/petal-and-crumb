import * as THREE from 'three';
// Texto dentro do mundo (plaquinhas, fichas, páginas). draw(g, w, h) pinta num canvas de w×h px; redraw() repinta; redesenha sozinho ao trocar o idioma.
export function createSign(ctx, { w = 512, h = 256, width = 1, draw, material, emissive = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = material || new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, transparent: true, ...(emissive ? { emissive: '#ffffff', emissiveMap: t, emissiveIntensity: emissive } : {}) }); if (material) m.map = t; const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * h / w), m); mesh.receiveShadow = true;
  const redraw = () => { g.clearRect(0, 0, w, h); draw?.(g, w, h); t.needsUpdate = true; }; redraw(); const off = ctx.events.on('lang', redraw);
  return { mesh, canvas: c, texture: t, redraw, dispose() { off(); t.dispose(); m.dispose(); mesh.geometry.dispose(); mesh.removeFromParent(); } };
}
export const FONT = "Georgia, 'Times New Roman', serif";
// escreve com quebra de linha; devolve o y final
export function wrap(g, text, x, y, maxW, lh) { let l = ''; for (const p of String(text).split('\n')) { for (const w of p.split(' ')) { const n = l ? l + ' ' + w : w; if (l && g.measureText(n).width > maxW) { g.fillText(l, x, y); y += lh; l = w; } else l = n; } g.fillText(l, x, y); y += lh; l = ''; } return y; }
