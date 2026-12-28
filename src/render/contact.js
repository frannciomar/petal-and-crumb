import * as THREE from 'three';
// Sombra de contato: a bancada em uso é vista de baixo por uma câmera ortográfica; quem está perto do tampo escurece um mapa, que é borrado e lido pelo material do tampo.
// Só é refeita de vez em quando: não acrescenta desenhos ao quadro comum e vale também no Baixo.
const SPAN = 8.6, TOP = 0.75;
export function createContact(renderer, scene, stations) {
  const U = { tContact: { value: null }, uContact: { value: new THREE.Vector4(0, 0, 1, 0) }, uContactK: { value: 0 } }, cam = new THREE.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 0, TOP);
  const opt = { depthBuffer: true, type: THREE.UnsignedByteType }, A = new THREE.WebGLRenderTarget(256, 256, opt), B = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: false });
  const dep = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending }); dep.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace(/gl_FragColor = vec4\( vec3\( 1\.0 - fragCoordZ \), opacity \);/, 'gl_FragColor = vec4(vec3(pow(1.0 - fragCoordZ, 2.2)), 1.0);'); };
  const cam2 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const blur = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D t; uniform vec2 d; varying vec2 vUv; void main(){ float s = 0.0, w = 0.0; for (int i = -6; i <= 6; i++) { float x = float(i), k = exp(-x * x / 14.0); s += texture2D(t, vUv + d * x).r * k; w += k; } gl_FragColor = vec4(vec3(s / w), 1.0); }' });
  const quad = new THREE.Mesh(tri, blur), qs = new THREE.Scene(); quad.frustumCulled = false; qs.add(quad); const clear = new THREE.Color();
  return {
    uniforms: U,
    render(where) {
      const st = stations()[where]; if (!st) return; const back = [], hide = o => { if (o.visible) { o.visible = false; back.push(o); } };
      for (const o of scene.children) if (o !== st && !o.isLight) hide(o); for (const o of st.children) if (o.name === 'fixture' || o.name === 'window') hide(o);
      cam.position.set(st.position.x, -0.012, st.position.z); cam.up.set(0, 0, 1); cam.lookAt(st.position.x, 1, st.position.z); cam.updateMatrixWorld();
      const old = renderer.getRenderTarget(), bg = scene.background, au = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate, ca = renderer.getClearAlpha(); renderer.getClearColor(clear); renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
      try { scene.background = null; scene.overrideMaterial = dep; renderer.setClearColor(0x000000, 1); renderer.setRenderTarget(A); renderer.clear(); renderer.render(scene, cam); } finally { scene.overrideMaterial = null; scene.background = bg; for (const o of back) o.visible = true; }
      // duas voltas: contato firme e uma penumbra mais larga
      for (const k of [1, 1.7]) { blur.uniforms.t.value = A.texture; blur.uniforms.d.value.set(k / 256, 0); renderer.setRenderTarget(B); renderer.render(qs, cam2); blur.uniforms.t.value = B.texture; blur.uniforms.d.value.set(0, k / 256); renderer.setRenderTarget(A); renderer.render(qs, cam2); }
      renderer.setClearColor(clear, ca); renderer.setRenderTarget(old); renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = nu; U.tContact.value = A.texture; U.uContact.value.set(st.position.x, st.position.z, 1 / SPAN, 0); U.uContactK.value = 1;
    }
  };
}
