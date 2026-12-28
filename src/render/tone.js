import * as THREE from 'three';
// Curva de filme do jogo, igual em todos os níveis (no Baixo roda dentro de cada material, sem pós-processamento):
// ACES + sombras quentes + altas-luzes creme + um pouco mais de cor. Precisa rodar antes de compilar qualquer material.
export function installTone() {
  THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\([^}]*\}/, `vec3 CustomToneMapping( vec3 color ) {
  vec3 c = ACESFilmicToneMapping(color); float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(l), c, 1.1), 0.0);
  c *= mix(vec3(1.05, 0.985, 0.93), vec3(1.0, 0.99, 0.965), smoothstep(0.0, 0.5, l));
  return saturate(c);
}`);
}
