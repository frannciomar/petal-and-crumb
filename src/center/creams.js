import * as THREE from 'three';
import { CREAMS, PASTES } from '../data/catalog.js';
import { knifeTexture } from './knife.js';
// Aparência de cada creme. Um material por (tipo, uso, qualidade); a cor vem dos vértices ou de `color`.
const LOOK = {
  buttercream: { roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.38, k: 0.26 }, swissmeringue: { roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.26, k: 0.28 },
  whipped: { roughness: 0.55, clearcoat: 0.15, clearcoatRoughness: 0.5, k: 0.33 }, creamcheese: { roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3, k: 0.28 },
  custard: { roughness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.16, k: 0.33 }, meringue: { roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.25, k: 0.30 }, royal: { roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.5, k: 0.22 },
  icing: { roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.12, k: 0.25 }, mousse: { roughness: 0.6, k: 0.22 }, ganache: { roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.12, specularIntensity: 0.5, envMapIntensity: 0.6, k: 0.16, sc: '#d0713a' },
  brigadeiro: { roughness: 0.32, clearcoat: 0.28, clearcoatRoughness: 0.2, specularIntensity: 0.45, k: 0.04, sc: '#a04a20' }, dulce: { roughness: 0.16, clearcoat: 0.9, clearcoatRoughness: 0.1, k: 0.25, sc: '#ff9a3c' },
  caramel: { roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.04, specularIntensity: 0.4, envMapIntensity: 0.2, k: 0.36, sc: '#ff9020', opacity: 0.93 }, honeyglaze: { roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.04, specularIntensity: 0.4, envMapIntensity: 0.2, k: 0.39, sc: '#ffa628', opacity: 0.88 },
  jam: { roughness: 0.16, clearcoat: 0.7, clearcoatRoughness: 0.06, specularIntensity: 0.6, envMapIntensity: 0.5, k: 0.28, sc: '#ff2a30' }, mirror: { roughness: 0.09, clearcoat: 0.8, clearcoatRoughness: 0.02, envMapIntensity: 0.85, k: 0.09 }
};
const BLUR = new Set(['mirror', 'caramel', 'honeyglaze', 'ganache', 'jam', 'dulce', 'icing']);
export const creamInfo = t => CREAMS[t] || PASTES[t] || CREAMS.buttercream;
export const isPaste = t => !!PASTES[t];
export const isLiquid = t => BLUR.has(t);
export function createCreamMats(ctx) {
  const cache = new Map(), M = ctx.mats, guide = { value: 0 };   // guide: com o raspador na mão, o que falta alisar fica âmbar
  // sulcos do pente, riscos da espátula e migalhas presas, tudo por atributo aFx (pente, risco, migalha, molhado)
  function patch(m, key, marble) {
    const prev = m.onBeforeCompile; if (marble) m.userData.mc = { value: marble.map(c => new THREE.Color(c)) };
    m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); if (marble) s.uniforms.uMc = m.userData.mc; s.uniforms.uGd = guide; s.uniforms.uKn = { value: knifeTexture(ctx.settings.quality === 'low' ? 256 : 512) };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aFx; varying vec4 vFx; varying vec3 vOP, vTx, vTy, vTz; varying float vSu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = aFx; vOP = position; vSu = uv.x; vTx = normalMatrix[0]; vTy = normalMatrix[1]; vTz = normalMatrix[2];');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vFx; varying vec3 vOP, vTx, vTy, vTz; varying float vSu; uniform sampler2D uKn; uniform float uGd; ${marble ? `uniform vec3 uMc[${marble.length}];` : ''}
float cH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float cN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(cH(i), cH(i + vec3(1,0,0)), f.x), mix(cH(i + vec3(0,1,0)), cH(i + vec3(1,1,0)), f.x), f.y), mix(mix(cH(i + vec3(0,0,1)), cH(i + vec3(1,0,1)), f.x), mix(cH(i + vec3(0,1,1)), cH(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{ ${marble ? `vec3 q = vOP * vec3(1.5, 1.1, 1.5); vec3 w = vec3(cN(q * 1.3), cN(q * 1.3 + 7.1), cN(q * 1.3 + 13.7)); float t = cN(q * 1.7 + w * 3.4 + cN(q * 3.0 + w * 4.0) * 1.1) * 1.25 - 0.12; t = clamp(t, 0.0, 0.999) * float(${marble.length}); vec3 mc = uMc[0]; ${marble.map((_, i) => i ? `mc = mix(mc, uMc[${i}], smoothstep(${i.toFixed(1)} - 0.16, ${i.toFixed(1)} + 0.16, t));` : '').join(' ')} float ve = cN(q * 5.0 + w * 9.0); mc = mix(mc, uMc[0] * 0.55 + 0.45, smoothstep(0.72, 0.8, ve) * 0.35); diffuseColor.rgb *= mc;` : ''}
  if (vFx.z > 0.004) { float sp = cN(vOP * 46.0 + 3.0) * 0.8 + cN(vOP * 90.0) * 0.2; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.2, 0.07), smoothstep(0.9 - vFx.z * 0.22, 0.95 - vFx.z * 0.2, sp) * min(1.0, vFx.z * 2.5) * 0.8); }
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.5, 0.16), uGd * smoothstep(0.1, 0.36, vFx.y) * 0.55);
  diffuseColor.rgb *= 1.0 - vFx.x * 0.12 * (0.5 - 0.5 * cos(vOP.y * 70.0)); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ // passadas da espátula: na lateral correm em volta do bolo, no topo atravessam; quanto mais áspero o creme, mais fundas
  vec3 up = normalize(vTy); float sd = smoothstep(0.35, 0.7, 1.0 - abs(dot(normal, up))), amp = ${key === 'f' ? '0.02 + vFx.y * 0.4' : '0.1 + vFx.y * 1.05'};
  vec4 ks = texture2D(uKn, vec2(vSu, vOP.y * 0.8)), kt = texture2D(uKn, vOP.xz * 0.52 + 0.37); vec2 a = (ks.xy - 0.5) * 2.0, b = (kt.xy - 0.5) * 2.0; vec3 tg = normalize(cross(up, normal) + 1e-4); float kh = mix(kt.z, ks.z, sd) - 0.5;
  normal = normalize(normal + amp * (1.0 - vFx.x * sd * 0.8) * mix(normalize(vTx) * b.x + normalize(vTz) * b.y, tg * a.x + up * a.y, sd) - up * sin(vOP.y * 70.0) * vFx.x * 0.75 * sd);
  roughnessFactor = clamp(roughnessFactor - kh * 0.35 * min(1.0, amp), 0.05, 1.0); diffuseColor.rgb *= 1.0 + kh * 0.16 * min(1.0, amp * 1.4); }`); };
    m.customProgramCacheKey = () => 'ctr4' + key + (marble ? marble.length : 0) + (prev ? 's' : ''); return m;
  }
  // o topo da glaçagem é um espelho plano: visto de frente o sol o cobria com um véu cinza. O brilho direto fica para as bordas e os dedos.
  const calm = (m, k = 1) => { const prev = m.onBeforeCompile, key = m.customProgramCacheKey?.(); m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUpN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvUpN = normal.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUpN;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float fl = 1.0 - ${(0.86 * k).toFixed(2)} * smoothstep(0.86, 1.0, vUpN); reflectedLight.directSpecular *= fl; reflectedLight.indirectSpecular *= mix(1.0, fl, 0.92);
#ifdef USE_CLEARCOAT
clearcoatSpecularDirect *= fl; clearcoatSpecularIndirect *= mix(1.0, fl, 0.92);
#endif
}`); }; m.customProgramCacheKey = () => 'calm' + k + key; return m; };
  const base = (type, o) => { const L = LOOK[type] || LOOK.buttercream, { k = 0.3, sc = '#ffd2a0', opacity, ...p } = L; return M.make({ ...p, ...(p.envMapIntensity ? { envMap: ctx.scene.environment, envMapIntensity: p.envMapIntensity * 0.6 } : {}), ...(BLUR.has(type) ? {} : { bumpMap: M.tex.soft().bump, bumpScale: 0.5 }), ...(opacity && o.film ? { transparent: true, opacity } : {}), ...o.p }, { sss: k, sssColor: sc }); };
  const get = (key, f) => { key += ctx.settings.quality; let m = cache.get(key); if (!m) { m = f(); m.userData.shared = true; cache.set(key, m); } return m; };
  return {
    guide,
    // cobertura e recheio aberto (cor por vértice)
    skin: type => get('skin' + type, () => isPaste(type) ? patch(M.fondant({ vertexColors: true, roughness: type === 'modelchoc' ? 0.36 : 0.52, side: THREE.DoubleSide }), 'f') : patch(base(type, { p: { vertexColors: true, side: THREE.DoubleSide } }), 's')),
    // glaçagem; 2+ cores = mármore
    film: (type, colors) => { const cs = colors.slice(0, 4), key = 'film' + type + cs.join(''); return get(key, () => cs.length > 1 ? calm(patch(base(type, { film: true, p: { color: '#ffffff', side: THREE.DoubleSide } }), 'm', cs), type === 'mirror' ? 0.7 : 1) : (type === 'mirror' ? x => calm(x, 0.7) : calm)(base(type, { film: true, p: { color: cs[0], vertexColors: true, side: THREE.DoubleSide } }))); },
    // saco de confeitar e recheio visto de lado: cor no material, sombra das estrias nos vértices
    piped: (type, color) => get('pipe' + type + color, () => base(type, { p: { color, vertexColors: true, side: THREE.DoubleSide } })),
    solid: (type, color) => get('solid' + type + color, () => base(type, { p: { color } })),
    get, look: LOOK
  };
}
