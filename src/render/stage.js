import * as THREE from 'three';
import { createEnvironment } from './env.js';
import { installTone } from './tone.js';
import { createContact } from './contact.js';
import { STATIONS } from '../core/config.js';
installTone();
export const QUALITY_CFG = {
  low:    { pr: 1,   post: false, every: 3, shadow: 768, samples: 0, dof: 0, bloom: 0, tex: 256, particles: 260 },
  medium: { pr: 1.5, post: true,  every: 2, shadow: 1024, samples: 2, dof: 0, ao: 1, bloom: 4, tex: 512, particles: 700 },
  high:   { pr: 2,   post: true,  every: 1, shadow: 2048, samples: 4, dof: 1, ao: 1, bloom: 5, tex: 512, particles: 1500 }
};
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const DOWN = `uniform sampler2D t; uniform vec2 px; uniform float first; varying vec2 vUv;
vec3 s(vec2 o){ vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(40.0)); if (first > 0.5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(1.15, 2.6, l); c /= 1.0 + l * 0.12; } return c; }
void main(){ gl_FragColor = vec4(s(vec2(0.0)) * 0.5 + (s(vec2(1.,1.)) + s(vec2(-1.,1.)) + s(vec2(1.,-1.)) + s(vec2(-1.,-1.))) * 0.125, 1.0); }`;
const UP = `uniform sampler2D t; uniform vec2 px; uniform float k; varying vec2 vUv; vec3 g(float x, float y){ return texture2D(t, vUv + px * vec2(x, y)).rgb; }
void main(){ vec3 c = g(-1.,-1.) + g(1.,-1.) + g(-1.,1.) + g(1.,1.) + 2.0 * (g(-1.,0.) + g(1.,0.) + g(0.,1.) + g(0.,-1.)) + 4.0 * g(0.,0.); gl_FragColor = vec4(c / 16.0 * k, 1.0); }`;
// Oclusão de ambiente em meia resolução, a partir da profundidade (Alchemy AO, 11 amostras em espiral)
const AO = `uniform sampler2D tDepth; uniform float near, far, rad; uniform vec2 tanF, px; varying vec2 vUv;
float vz(vec2 uv){ float d = texture2D(tDepth, uv).x; return near * far / (far - d * (far - near)); }
vec3 P(vec2 uv){ float z = vz(uv); return vec3((uv * 2.0 - 1.0) * tanF * z, -z); }
void main(){ vec2 vUv = vUv + px * 0.25; vec3 p = P(vUv); if (-p.z > 40.0) { gl_FragColor = vec4(1.0); return; }
  vec3 a = P(vUv + vec2(px.x, 0.0)) - p, b = p - P(vUv - vec2(px.x, 0.0)), c = P(vUv + vec2(0.0, px.y)) - p, d = p - P(vUv - vec2(0.0, px.y));
  vec3 n = normalize(cross(abs(a.z) < abs(b.z) ? a : b, abs(c.z) < abs(d.z) ? c : d)); vec2 g = floor(mod(gl_FragCoord.xy, 4.0)); float ph = (g.x + g.y * 4.0) * 2.39996 * 0.62, s = 0.0;
  vec2 r = rad / (-p.z) / (2.0 * tanF);
  for (int i = 0; i < 11; i++) { float f = (float(i) + 0.6) / 11.0, an = float(i) * 2.39996 + ph; vec3 v = P(vUv + vec2(cos(an), sin(an)) * f * r) - p; float l = dot(v, v); s += max(0.0, dot(v, n) - 0.012 - 0.09 * sqrt(l)) / (l + 0.004) * smoothstep(rad * rad * 1.6, 0.0, l); }
  gl_FragColor = vec4(vec3(max(0.42, 1.0 - s * rad * 0.19)), 1.0); }`;
const AOBLUR = `uniform sampler2D t; uniform vec2 px; varying vec2 vUv; void main(){ float s = 0.0; for (int y = 0; y < 4; y++) for (int x = 0; x < 4; x++) s += texture2D(t, vUv + (vec2(float(x), float(y)) - 1.5) * px).r; gl_FragColor = vec4(vec3(s / 16.0), 1.0); }`;
const FINAL = `uniform sampler2D tScene, tBloom; uniform float bloomK, uTime, aspect, uFade; uniform vec2 px; varying vec2 vUv;
#ifdef USE_AO
uniform sampler2D tAO;
#endif
#ifdef DOF
uniform sampler2D tDepth; uniform float near, far, focus, pxDof, dofK;
float viewZ(vec2 uv){ float d = texture2D(tDepth, uv).x; return near * far / (far - d * (far - near)); }
float coc(vec2 uv){ float z = viewZ(uv); return (smoothstep(focus * 1.25, focus * 2.3, z) * 0.85 + smoothstep(focus * 0.72, focus * 0.35, z) * 0.7) * dofK; }
#endif
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec3 c = texture2D(tScene, vUv).rgb;
  #ifdef USE_AO
  float ao = texture2D(tAO, vUv).r;
  #endif
  #ifdef DOF
  float r = coc(vUv);
  if (r > 0.02) { vec3 a = c; float w = 1.0, ph = h21(gl_FragCoord.xy) * 6.283;
    for (int i = 0; i < 14; i++) { float f = float(i), an = f * 2.39996 + ph; vec2 q = vUv + vec2(cos(an), sin(an)) * sqrt((f + 0.5) / 14.0) * r * pxDof * px; float k = clamp(coc(q) * 1.4, 0.03, 1.0); a += min(texture2D(tScene, q).rgb, vec3(12.0)) * k; w += k; }
    c = a / w; }
  #endif
  #ifdef USE_AO
  c *= pow(vec3(ao), vec3(0.88, 1.0, 1.08) * (1.2 - 0.85 * c / (c + 0.35)));
  #endif
  c += texture2D(tBloom, vUv).rgb * bloomK * vec3(1.08, 1.0, 0.88);
  vec2 v = (vUv - 0.5) * vec2(min(aspect, 1.0) * 0.55 + 0.45, 1.0); c *= mix(1.0, 0.5, smoothstep(0.32, 0.92, length(v) * 1.25)); c *= uFade;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (h21(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.012;
}`;
export function createStage(canvas, settings) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
  renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 0.92; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#1c1310'); scene.environment = createEnvironment(renderer); scene.environmentIntensity = 0.62;
  const camera = new THREE.PerspectiveCamera(50, 1, 0.3, 70); scene.add(camera);
  // Sol da janela (única luz com sombra, acompanha a bancada em uso) + pendente quente
  const sun = new THREE.DirectionalLight('#ffdcb0', 3.4), SUN = new THREE.Vector3(-9, 9.6, -2.6); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 28 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3; sun.shadow.intensity = 0.94; scene.add(sun, sun.target);
  const lamp = new THREE.PointLight('#ffd0a4', 26, 24, 2), up = new THREE.HemisphereLight('#f4ecea', '#7d5a48', 0.5), front = new THREE.DirectionalLight('#f0ece8', 0.85); scene.add(lamp, up, front, front.target);   // front: preenchimento sem sombra, vem de trás do jogador
  const cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(tri), qs = new THREE.Scene(); quad.frustumCulled = false; qs.add(quad);
  const V2 = () => ({ value: new THREE.Vector2() }), mk = (fragmentShader, uniforms, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const down = mk(DOWN, { t: { value: null }, px: V2(), first: { value: 0 } }), upm = mk(UP, { t: { value: null }, px: V2(), k: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
  const fin = mk(FINAL, { tScene: { value: null }, tBloom: { value: null }, tDepth: { value: null }, bloomK: { value: 0.16 }, uTime: { value: 0 }, aspect: { value: 1 }, tAO: { value: null }, uFade: { value: 1 }, px: V2(), near: { value: camera.near }, far: { value: camera.far }, focus: { value: 10 }, pxDof: { value: 6 }, dofK: { value: 1 } }, { toneMapped: true });
  const aom = mk(AO, { tDepth: { value: null }, near: { value: camera.near }, far: { value: camera.far }, rad: { value: 0.55 }, tanF: V2(), px: V2() }), contact = createContact(renderer, scene, () => stage.stations || {});
  const aob = mk(AOBLUR, { t: { value: null }, px: V2() }); let rt = null, art = null, art2 = null, chain = [], cfg = QUALITY_CFG.medium, W = 1, H = 1, time = 0, tick = 0, lastAt = '', wasBusy = false; let yaw = 0, cMid = false, cAge = 1e9, cAt = ''; const t0 = new THREE.Vector3(), t1 = new THREE.Vector3();
  const pass = (m, target) => { quad.material = m; renderer.setRenderTarget(target); renderer.render(qs, cam2); };
  function allocate() {
    if (rt) { rt.depthTexture?.dispose(); rt.dispose(); rt = null; } art?.dispose(); art2?.dispose(); art = art2 = null; chain.forEach(c => c.dispose()); chain = []; if (!cfg.post) return;
    const w = Math.max(1, Math.floor(W * renderer.getPixelRatio())), h = Math.max(1, Math.floor(H * renderer.getPixelRatio())); rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: cfg.samples }); if (cfg.dof || cfg.ao) rt.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    if (cfg.ao) { art = new THREE.WebGLRenderTarget(w >> 1, h >> 1, { depthBuffer: false }); art2 = art.clone(); aob.uniforms.px.value.set(2 / w, 2 / h); aom.uniforms.px.value.set(2 / w, 2 / h); }
    for (let i = 0, a = w >> 1, b = h >> 1; i < cfg.bloom && a > 8 && b > 8; i++, a >>= 1, b >>= 1) chain.push(new THREE.WebGLRenderTarget(a, b, { type: THREE.HalfFloatType, depthBuffer: false })); fin.uniforms.px.value.set(1 / w, 1 / h); fin.uniforms.pxDof.value = h / 280;
  }
  // no retrato só cabe uma estação na tela: o conteúdo das outras fica fora do desenho e da sombra
  function hideFar(where) { const l = []; if (camera.aspect > 0.8 || stage.moving) return l; for (const id in STATIONS) if (id !== where) for (const o of scene.getObjectByName(id)?.children || []) if (o.visible && o.name !== 'fixture') { o.visible = false; l.push(o); } return l; }
  const stage = {
    renderer, scene, camera, sun, lamp, hemi: up, fx: fin.uniforms, contact, stations: null, get cfg() { return cfg; }, get size() { return { w: W, h: H }; },
    setQuality(q) { cfg = QUALITY_CFG[q] || QUALITY_CFG.medium; if (sun.shadow.mapSize.x !== cfg.shadow) { sun.shadow.mapSize.set(cfg.shadow, cfg.shadow); sun.shadow.map?.dispose(); sun.shadow.map = null; } fin.defines = { ...(cfg.dof ? { DOF: 1 } : {}), ...(cfg.ao ? { USE_AO: 1 } : {}) }; fin.needsUpdate = true; renderer.shadowMap.needsUpdate = true; stage.resize(); },
    resize() { W = canvas.clientWidth || innerWidth || 390; H = canvas.clientHeight || innerHeight || 844; renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, cfg.pr)); renderer.setSize(W, H, false); const a = W / H; camera.aspect = a; camera.fov = a < 1 ? 58 : 42; camera.updateProjectionMatrix(); fin.uniforms.aspect.value = a; { const h = Math.tan(camera.fov * Math.PI / 360); aom.uniforms.tanF.value.set(h * a, h); } { const e = a < 0.8 ? 5.4 : 7.4, c = sun.shadow.camera; if (c.right !== e) { c.left = c.bottom = -e; c.right = c.top = e; c.updateProjectionMatrix(); } } allocate(); },
    // where: estação em uso; focus: distância nítida
    // busy: algo se move sob o dedo ou a câmera anda. Parado, a sombra é refeita de vez em quando
    render(dt, where = 'center', focus = 10, close = false, busy = true) {
      const back = hideFar(where); try { stage.draw(dt, where, focus, close, busy); } finally { for (const o of back) o.visible = true; }
    },
    draw(dt, where, focus, close, busy) {
      time += dt; const S = STATIONS[where]; t0.set(...S.pos); const k = 1 - Math.exp(-dt * 5); sun.target.position.lerp(t0, k); sun.target.position.y = 0; yaw += Math.atan2(Math.sin(S.yaw - yaw), Math.cos(S.yaw - yaw)) * k; sun.position.copy(t1.copy(SUN).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw)).add(sun.target.position); front.target.position.copy(sun.target.position); front.position.set(4.5, 4.5, 8).applyAxisAngle(THREE.Object3D.DEFAULT_UP, S.yaw).add(sun.target.position); lamp.position.set(0, 0, 3).applyAxisAngle(THREE.Object3D.DEFAULT_UP, S.yaw).add(sun.target.position); lamp.position.y = 8.2;
      const u = fin.uniforms; u.focus.value += (focus - u.focus.value) * k; u.dofK.value += ((close ? 1 : 0.6) - u.dofK.value) * k;
      tick++; cAge++; /* sombra de contato: ao trocar de bancada, ao soltar o dedo e, mexendo, algumas vezes por segundo */ if (where !== cAt || (busy !== wasBusy && !busy) || (busy && !stage.moving && (cfg.ao ? cAge > cfg.every * 14 : !cMid && cAge > 20))) { contact.render(where); cMid = busy && where === cAt; cAt = where; cAge = 0; } /* no Baixo, uma vez só por gesto */ if (!busy) cMid = false;
      if (tick % (busy ? cfg.every : cfg.every * 12) === 0 || where !== lastAt || busy !== wasBusy) renderer.shadowMap.needsUpdate = true; lastAt = where; wasBusy = busy; renderer.shadowMap.autoUpdate = false;
      if (!cfg.post) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      renderer.setRenderTarget(rt); renderer.render(scene, camera); let src = rt; if (cfg.ao) { aom.uniforms.tDepth.value = rt.depthTexture; pass(aom, art); aob.uniforms.t.value = art.texture; pass(aob, art2); u.tAO.value = art2.texture; }
      for (let i = 0; i < chain.length; i++) { down.uniforms.t.value = src.texture; down.uniforms.first.value = i ? 0 : 1; down.uniforms.px.value.set(1 / src.width, 1 / src.height); pass(down, chain[i]); src = chain[i]; }
      const ac = renderer.autoClear; renderer.autoClear = false; for (let i = chain.length - 1; i > 0; i--) { upm.uniforms.t.value = chain[i].texture; upm.uniforms.px.value.set(1 / chain[i].width, 1 / chain[i].height); upm.uniforms.k.value = 0.85; pass(upm, chain[i - 1]); } renderer.autoClear = ac;
      u.tScene.value = rt.texture; u.tBloom.value = chain[0]?.texture || null; u.tDepth.value = rt.depthTexture || null; u.uTime.value = time % 100; pass(fin, null);
    },
    compile() { const o = renderer.getRenderTarget(); renderer.setRenderTarget(cfg.post ? rt : null); renderer.compile(scene, camera); renderer.setRenderTarget(o); },
    // foto do quadro atual (álbum): dataURL jpeg
    photo(w = 360) { stage.render(0, stage.last || 'center', fin.uniforms.focus.value); const c = document.createElement('canvas'); c.width = w; c.height = Math.round(w * H / W); c.getContext('2d').drawImage(canvas, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.8); }
  };
  stage.setQuality(settings.quality); return stage;
}
