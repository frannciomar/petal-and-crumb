import * as THREE from 'three';
// Mapa de ambiente para reflexos: confeitaria ao entardecer, janela quente de um lado e penumbra do outro, filtrada por PMREM.
export function createEnvironment(renderer) {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1), all = [];
  const add = (c, k, pos, size, side = THREE.FrontSide) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side })); m.position.set(...pos); m.scale.set(...size); s.add(m); all.push(m.material); };
  add('#5c4a40', 0.42, [0, 2, 0], [20, 14, 20], THREE.BackSide); add('#dcc8b4', 0.45, [0, 8.9, 0], [20, 0.1, 20]); add('#6b5444', 0.42, [0, -4.9, 0], [20, 0.1, 20]);
  // janela em folhas (os montantes escuros desenham o reflexo) e uma lateral, de onde vem o sol
  for (const x of [-2.6, -0.9, 0.9, 2.6]) for (const y of [3, 5.6]) add('#fff1de', 9, [x, y, -9.8], [1.4, 2.2, 0.1]);
  for (const z of [-5, -2.8, -0.6]) for (const y of [2.8, 5.6]) add('#ffe8c6', 13, [-9.7, y, z], [0.1, 2.3, 1.8]);
  add('#ffc98a', 16, [0, 7.8, 1], [1.2, 0.2, 1.2]); add('#ffc98a', 9, [5, 7.2, 5], [0.9, 0.2, 0.9]);
  add('#f6ece6', 1.0, [1, 4.6, 9.8], [9, 3.4, 0.1]); for (const x of [-5.4, 3.6]) add('#fff4e6', 7, [x, 3.4, 9.6], [0.9, 4.2, 0.1]); add('#8a6242', 0.6, [9.8, 1, 0], [0.1, 5, 14]); add('#2a1c14', 0.5, [4, -1.5, 9.7], [12, 3, 0.1]);
  add('#ffe2bc', 2.2, [9.7, 4.2, 2.5], [0.1, 3, 1.6]);
  const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(s, 0.012); g.dispose(); box.dispose(); all.forEach(m => m.dispose()); return rt.texture;
}
