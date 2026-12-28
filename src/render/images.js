import * as THREE from 'three';
// Imagens opcionais (Google Flow). image('logo.png') -> Promise<HTMLImageElement|null>; null = arquivo ainda não existe, use o desenho procedural.
import { IMAGES } from '../data/images.js';
const cache = new Map();
export function image(name) {
  if (cache.has(name)) return cache.get(name);
  const p = !IMAGES[name]?.ready ? Promise.resolve(null) : new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = 'assets/img/' + name; }); cache.set(name, p); return p;
}
export const imageTexture = async name => { const i = await image(name); if (!i) return null; const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
