// Fotografa o bolo pronto numa cena própria (sem mexer na cozinha) e guarda miniaturas em JPEG.
import * as THREE from 'three';
const MAX = 14, SIZE = 256;
export function createAlbum(ctx, st) {
  const imgs = new Map();
  function shoot(cake) {
    let obj; try { obj = ctx.build.cake(cake); } catch (e) { console.warn('[álbum]', e); return null; } if (!obj) return null;
    const R = ctx.renderer, sc = new THREE.Scene(); sc.background = new THREE.Color('#d8b9a4'); sc.environment = ctx.scene.environment; sc.environmentIntensity = ctx.scene.environmentIntensity ?? 1; const sun = new THREE.DirectionalLight('#ffe9cf', 2.6); sun.position.set(-3, 5, 4); sc.add(sun, obj); const plate = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 0.06, 48), new THREE.MeshStandardMaterial({ color: '#f7efe2', roughness: 0.3 })); plate.position.y = -0.03; sc.add(plate);
    const b = new THREE.Box3().setFromObject(obj), c = b.getCenter(new THREE.Vector3()), r = Math.max(0.8, b.getSize(new THREE.Vector3()).length() / 2), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60), d = r / Math.sin(0.244) * 0.98; cam.position.set(c.x + d * 0.3, c.y + d * 0.36, c.z + d * 0.88); cam.lookAt(c);
    const rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace, samples: 4 }), px = new Uint8Array(SIZE * SIZE * 4), old = R.getRenderTarget(), auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    try { R.setRenderTarget(rt); R.clear(); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, px); } finally { R.setRenderTarget(old); R.shadowMap.autoUpdate = auto; rt.dispose(); plate.geometry.dispose(); plate.material.dispose(); obj.traverse(o => o.geometry?.dispose()); }
    const k = document.createElement('canvas'); k.width = k.height = SIZE; const g = k.getContext('2d'), id = g.createImageData(SIZE, SIZE); for (let y = 0; y < SIZE; y++) id.data.set(px.subarray((SIZE - 1 - y) * SIZE * 4, (SIZE - y) * SIZE * 4), y * SIZE * 4); for (let i = 3; i < id.data.length; i += 4) id.data[i] = 255; g.putImageData(id, 0, 0); return k;
  }
  return {
    add(cake, res) { const k = shoot(cake), a = { id: res.recipe?.id || null, score: res.score, at: ctx.clock.now(), img: k ? k.toDataURL('image/jpeg', 0.8) : '' }; st.album.push(a); while (st.album.length > MAX) st.album.shift(); ctx.save.touch(); if (k) imgs.set(a.at, k); return k; },
    image(a, ready) { if (imgs.has(a.at)) return imgs.get(a.at); if (!a.img) return null; const i = new Image(); i.onload = ready; i.src = a.img; imgs.set(a.at, i); return i; }
  };
}
