import * as THREE from 'three';
import { CREAMS, PASTES } from '../data/catalog.js';
// Aparência de cada creme. Um material por (tipo, uso, qualidade); a cor vem dos vértices ou de `color`.
const LOOK = {
  buttercream: { roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.38, k: 0.26 }, swissmeringue: { roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.26, k: 0.28 },
  whipped: { roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5, k: 0.33 }, creamcheese: { roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3, k: 0.28 },
  custard: { roughness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.16, k: 0.33 }, meringue: { roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.25, k: 0.30 }, royal: { roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.5, k: 0.22 },
  icing: { roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.12, k: 0.25 }, mousse: { roughness: 0.6, k: 0.22 }, ganache: { roughness: 0.27, clearcoat: 0.6, clearcoatRoughness: 0.09, specularIntensity: 0.55, k: 0.16, sc: '#d0713a' },
  brigadeiro: { roughness: 0.32, clearcoat: 0.28, clearcoatRoughness: 0.2, specularIntensity: 0.45, k: 0.04, sc: '#a04a20' }, dulce: { roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.1, k: 0.25, sc: '#ff9a3c' },
  caramel: { roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.04, specularIntensity: 0.4, envMapIntensity: 0.2, k: 0.36, sc: '#ff9020', opacity: 0.93 }, honeyglaze: { roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.04, specularIntensity: 0.4, envMapIntensity: 0.2, k: 0.39, sc: '#ffa628', opacity: 0.88 },
  jam: { roughness: 0.16, clearcoat: 0.7, clearcoatRoughness: 0.06, specularIntensity: 0.6, envMapIntensity: 0.5, k: 0.28, sc: '#ff2a30' }, mirror: { roughness: 0.09, clearcoat: 0.8, clearcoatRoughness: 0.02, envMapIntensity: 0.85, k: 0.09 }
};
const BLUR = new Set(['mirror', 'caramel', 'honeyglaze', 'ganache', 'jam', 'dulce', 'icing']);
export const creamInfo = t => CREAMS[t] || PASTES[t] || CREAMS.buttercream;
export const isPaste = t => !!PASTES[t];
export const isLiquid = t => BLUR.has(t);
export function createCreamMats(ctx) {
  const cache = new Map(), M = ctx.mats;
  // sulcos do pente, riscos da espátula e migalhas presas, tudo por atributo aFx (pente, risco, migalha, molhado)
  function patch(m, key, marble) {
    const prev = m.onBeforeCompile; if (marble) m.userData.mc = { value: marble.map(c => new THREE.Color(c)) };
    m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); if (marble) s.uniforms.uMc = m.userData.mc;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFx; varying vec4 vFx; varying vec3 vOP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = aFx; vOP = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vFx; varying vec3 vOP; ${marble ? `uniform vec3 uMc[${marble.length}];` : ''}
float cH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float cN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(cH(i), cH(i + vec3(1,0,0)), f.x), mix(cH(i + vec3(0,1,0)), cH(i + vec3(1,1,0)), f.x), f.y), mix(mix(cH(i + vec3(0,0,1)), cH(i + vec3(1,0,1)), f.x), mix(cH(i + vec3(0,1,1)), cH(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{ ${marble ? `vec3 q = vOP * vec3(1.5, 1.1, 1.5); vec3 w = vec3(cN(q * 1.3), cN(q * 1.3 + 7.1), cN(q * 1.3 + 13.7)); float t = cN(q * 1.7 + w * 3.4 + cN(q * 3.0 + w * 4.0) * 1.1) * 1.25 - 0.12; t = clamp(t, 0.0, 0.999) * float(${marble.length}); vec3 mc = uMc[0]; ${marble.map((_, i) => i ? `mc = mix(mc, uMc[${i}], smoothstep(${i.toFixed(1)} - 0.16, ${i.toFixed(1)} + 0.16, t));` : '').join(' ')} float ve = cN(q * 5.0 + w * 9.0); mc = mix(mc, uMc[0] * 0.55 + 0.45, smoothstep(0.72, 0.8, ve) * 0.35); diffuseColor.rgb *= mc;` : ''}
  float sp = cN(vOP * 46.0 + 3.0) * 0.8 + cN(vOP * 90.0) * 0.2; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.2, 0.07), smoothstep(0.9 - vFx.z * 0.22, 0.95 - vFx.z * 0.2, sp) * min(1.0, vFx.z * 2.5) * 0.8); diffuseColor.rgb *= 0.95; diffuseColor.rgb *= 1.0 - vFx.x * 0.16 * (0.5 - 0.5 * cos(vOP.y * 70.0)); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); float side = 1.0 - abs(dot(normal, up)); float rg = 0.2 + vFx.y; float a = atan(vOP.x, vOP.z), rr = length(vOP.xz);
  vec3 sp3 = side > 0.45 ? vec3(vOP.x * 1.6, vOP.y * 21.0, vOP.z * 1.6) : vec3(rr * 19.0, 1.0, a * 1.6 + rr * 2.0); float n0 = cN(sp3), n1 = cN(sp3 + (side > 0.45 ? vec3(0.0, 0.4, 0.0) : vec3(0.4, 0.0, 0.0)));
  vec3 rad = normalize((viewMatrix * vec4(vOP.x, 0.0, vOP.z, 0.0)).xyz + 1e-4); vec3 dir = side > 0.45 ? up : rad; normal = normalize(normal + dir * ((n1 - n0) * rg * 1.5 - sin(vOP.y * 70.0) * vFx.x * 0.75 * side));
  #ifdef FINO
  // passada larga da espátula em arco, riscos finos e bolhinhas de ar na superfície
  vec3 q = side > 0.45 ? vec3(a * 2.2, vOP.y * 5.0 + sin(a * 3.0) * 0.5, rr * 2.0) : vec3(vOP.xz * 2.2, 3.0); float w0 = cN(q + 5.0), w1 = cN(q + 5.0 + (side > 0.45 ? vec3(0.0, 0.35, 0.0) : vec3(0.35, 0.0, 0.0)));
  float f0 = cN(sp3 * vec3(2.0, 3.1, 2.0) + 9.0), pb = cN(vOP * 34.0 + 11.0); normal = normalize(normal + dir * ((w1 - w0) * 0.42 + (f0 - 0.5) * 0.1 * (0.5 + rg)) + (cN(vOP * 70.0) - 0.5) * 0.05 * up); float pit = smoothstep(0.86, 0.94, pb); roughnessFactor = min(1.0, roughnessFactor + pit * 0.25 + (f0 - 0.5) * 0.12); diffuseColor.rgb *= 1.0 - pit * 0.1 - (0.5 - w0) * 0.05;
  #endif
}`); };
    if (ctx.settings.quality !== 'low') m.defines = { ...m.defines, FINO: 1 }; m.customProgramCacheKey = () => 'ctr' + (m.defines?.FINO ? 'f' : '') + key + (marble ? marble.length : 0); return m;
  }
  const base = (type, o) => { const L = LOOK[type] || LOOK.buttercream, { k = 0.3, sc = '#ffd2a0', opacity, ...p } = L; return M.make({ ...p, ...(p.envMapIntensity ? { envMap: ctx.scene.environment, envMapIntensity: p.envMapIntensity * 0.6 } : {}), ...(BLUR.has(type) ? {} : { bumpMap: M.tex.soft().bump, bumpScale: 0.5 }), ...(opacity && o.film ? { transparent: true, opacity } : {}), ...o.p }, { sss: k, sssColor: sc }); };
  const get = (key, f) => { key += ctx.settings.quality; let m = cache.get(key); if (!m) { m = f(); m.userData.shared = true; cache.set(key, m); } return m; };
  return {
    // cobertura e recheio aberto (cor por vértice)
    skin: type => get('skin' + type, () => isPaste(type) ? patch(M.fondant({ vertexColors: true, roughness: type === 'modelchoc' ? 0.36 : 0.52, side: THREE.DoubleSide }), 'f') : patch(base(type, { p: { vertexColors: true, side: THREE.DoubleSide } }), 's')),
    // glaçagem; 2+ cores = mármore
    film: (type, colors) => { const cs = colors.slice(0, 4), key = 'film' + type + cs.join(''); return get(key, () => cs.length > 1 ? patch(base(type, { film: true, p: { color: '#ffffff', side: THREE.DoubleSide } }), 'm', cs) : base(type, { film: true, p: { color: cs[0], vertexColors: true, side: THREE.DoubleSide } })); },
    // saco de confeitar e recheio visto de lado: cor no material, sombra das estrias nos vértices
    piped: (type, color) => get('pipe' + type + color, () => base(type, { p: { color, vertexColors: true, side: THREE.DoubleSide } })),
    solid: (type, color) => get('solid' + type + color, () => base(type, { p: { color } })),
    get, look: LOOK
  };
}
