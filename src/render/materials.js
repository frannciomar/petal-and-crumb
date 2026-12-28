import * as THREE from 'three';
import * as X from './textures.js';
// Fábrica de materiais PBR. ctx.mats.nome({ color, ...parâmetros do three }) -> material NOVO a cada chamada (as texturas são compartilhadas).
// "Physical" (verniz, transmissão) só entra no Médio/Alto; no Baixo vira Standard com aparência próxima.
const PHYS = ['clearcoat', 'clearcoatRoughness', 'transmission', 'thickness', 'ior', 'attenuationColor', 'attenuationDistance', 'sheen', 'sheenColor', 'sheenRoughness', 'iridescence', 'iridescenceIOR', 'specularIntensity', 'anisotropy'];
export function createMaterials(ctx) {
  const lvl = () => ctx.settings.quality;
  function make(p, { sss = 0, sssColor } = {}) {
    let m; const q = { ...p };
    if (q.transmission) { /* transmissão real redesenha a cena inteira: vidro e calda usam transparência comum */ q.transparent = true; q.opacity ??= 1 - q.transmission * 0.72; q.depthWrite ??= false; delete q.transmission; delete q.thickness; }
    if (lvl() === 'low') { if (q.clearcoat) { q.roughness = Math.min(q.roughness ?? 1, (q.clearcoatRoughness ?? 0.1) + 0.22); } for (const k of PHYS) delete q[k]; m = new THREE.MeshStandardMaterial(q); }
    else m = PHYS.some(k => q[k]) ? new THREE.MeshPhysicalMaterial(q) : new THREE.MeshStandardMaterial(q);
    return sss ? soft(m, sss, sssColor) : m;
  }
  // Translucidez barata de comida: o sol contorna a forma e avermelha a passagem para a sombra (wrap), e a borda fina deixa passar luz.
  function soft(m, k = 0.25, color) {
    const col = new THREE.Color(color || '#ffb27a'); m.userData.sss = { k: { value: k }, c: { value: col } };
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); s.uniforms.uSss = m.userData.sss.k; s.uniforms.uSssC = m.userData.sss.c;
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uSss; uniform vec3 uSssC;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float sssK = uSss; vec3 sL = directionalLights[0].direction; float nl = dot(normal, sL), wr = max(0.0, (nl + 0.55) / 1.55); wr = wr * wr - max(0.0, nl) * 0.42; float rim = 1.0 - saturate(dot(normal, normalize(vViewPosition))), back = pow(saturate(-dot(normalize(vViewPosition), sL) * 0.6 + 0.4), 2.0);
  reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * mix(vec3(1.0), uSssC, 0.7) * sssK * RECIPROCAL_PI * (max(0.0, wr) * 0.75 + 0.05 + rim * rim * (0.1 + 0.5 * back)); }
#endif`); };
    const key = m.customProgramCacheKey?.bind(m); m.customProgramCacheKey = () => 'sss' + (key ? key().length : ''); return m;
  }
  const rep = (t, r) => { if (!t || !r) return t; const c = t.clone(); c.repeat.set(...[].concat(r, r).slice(0, 2)); c.needsUpdate = true; return c; };
  const M = {
    make, soft, repeat: rep, tex: X,
    steel: p => make({ color: '#cdc9c3', metalness: 1, roughness: 0.24, ...p }),
    brushed: p => make({ color: '#c2bfba', metalness: 1, roughness: 0.46, roughnessMap: X.brushed().bump, ...p }),
    copper: p => make({ color: '#d47443', metalness: 1, roughness: 0.24, roughnessMap: X.worn().bump, ...p }), gold: p => make({ color: '#d9a548', metalness: 1, roughness: 0.3, ...p }),
    iron: p => make({ color: '#3a3836', metalness: 0.85, roughness: 0.62, bumpMap: X.grain().bump, bumpScale: 0.6, ...p }),
    ceramic: p => make({ color: '#fbf7ef', roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.06, ...p }),
    clay: p => make({ color: '#b5673c', roughness: 0.88, bumpMap: X.plaster('#ffffff').bump, bumpScale: 1.2, ...p }),
    glass: p => make({ color: '#ffffff', roughness: 0.03, transmission: 1, thickness: 0.06, ior: 1.48, envMapIntensity: 1.3, ...p }),
    plastic: p => make({ color: '#ffffff', roughness: 0.42, ...p }), rubber: p => make({ color: '#2c2a2b', roughness: 0.85, ...p }),
    wood: ({ color = '#9a673c', planks, r, ...p } = {}) => { const t = X.wood(color, { planks }); return make({ map: rep(t.map, r), normalMap: rep(t.normal, r), normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.58, ...p }); },
    marble: ({ color, vein, r, ...p } = {}) => make({ map: rep(X.marble(color, vein).map, r), roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.08, ...p }),
    cloth: p => make({ color: '#efe7da', roughness: 0.95, sheen: 0.6, bumpMap: X.grain().bump, bumpScale: 1, ...p }), paper: p => make({ color: '#f3e6cb', roughness: 0.92, ...p }),
    // comida
    sponge: ({ color = '#e8c585', dense = 0.3, r, ...p } = {}) => { const t = X.crumb(dense); return make({ color, map: rep(t.map, r), normalMap: rep(t.normal, r), normalScale: new THREE.Vector2(1.15, 1.15), roughness: 0.93, ...p }, { sss: 0.45, sssColor: '#ffb070' }); },
    crust: ({ color = '#a8682c', ...p } = {}) => make({ color, bumpMap: X.crumb(0.8).bump, bumpScale: 1.2, roughness: 0.68, ...p }, { sss: 0.15 }),
    batter: p => make({ color: '#f0d394', roughness: 0.28, clearcoat: 0.55, clearcoatRoughness: 0.2, bumpMap: X.soft().bump, bumpScale: 0.6, ...p }, { sss: 0.4 }),
    cream: p => make({ color: '#fff4de', roughness: 0.46, clearcoat: 0.22, clearcoatRoughness: 0.4, bumpMap: X.soft().bump, bumpScale: 0.5, ...p }, { sss: 0.5, sssColor: '#ffd2a0' }),
    fondant: p => make({ color: '#ffffff', roughness: 0.58, sheen: 0.35, sheenRoughness: 0.5, ...p }, { sss: 0.45, sssColor: '#ffd9c0' }),
    petal: p => make({ color: '#f2a7b5', roughness: 0.55, sheen: 0.7, sheenRoughness: 0.4, side: THREE.DoubleSide, ...p }, { sss: 0.75, sssColor: '#ff9a88' }),
    chocolate: p => make({ color: '#3a1c10', roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.22, ...p }, { sss: 0.08 }),
    ganache: p => make({ color: '#2f140a', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06, ...p }),
    mirror: p => make({ color: '#d43b66', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.015, envMapIntensity: 1.35, ...p }, { sss: 0.15 }),
    syrup: p => make({ color: '#d8901c', roughness: 0.05, transmission: 0.85, thickness: 0.5, ior: 1.48, attenuationColor: new THREE.Color('#c8780c'), attenuationDistance: 0.7, ...p }),
    water: p => make({ color: '#eef8fa', roughness: 0.02, transmission: 0.95, thickness: 0.3, ior: 1.33, ...p }),
    powder: ({ color = '#f7f0e0', ...p } = {}) => make({ color, bumpMap: X.grain().bump, bumpScale: 1.6, roughness: 1, ...p }, { sss: 0.25, sssColor: '#fff0dd' }),
    crystal: p => make({ color: '#ffffff', bumpMap: X.grain().bump, bumpScale: 3, roughness: 0.35, ...p }, { sss: 0.3, sssColor: '#ffffff' }),
    butter: p => make({ color: '#f7dc83', roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.3, ...p }, { sss: 0.55, sssColor: '#ffc65a' }),
    fruit: p => make({ color: '#c91f2c', roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.1, ...p }, { sss: 0.4, sssColor: '#ff6a50' }),
    glow: p => new THREE.MeshBasicMaterial({ color: '#ffb35a', toneMapped: true, ...p })
  };
  return M;
}
