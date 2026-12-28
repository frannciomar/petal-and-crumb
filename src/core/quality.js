import { QUALITY } from './config.js';
// Palpite pelo aparelho e ajuste pelo fps medido (só quando a escolha é 'auto').
export const isMobile = () => matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 900;
export function guessQuality() {
  let gpu = '';
  try { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); gpu = g ? String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : ''; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* sem informação */ }
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 4;
  if (/swiftshader|llvmpipe|software/i.test(gpu)) return 'low';
  if (isMobile()) return /Adreno[^0-9]*[1-6][01]\d|Mali-(4|T|G3|G5[0-2])|PowerVR/i.test(gpu) || mem <= 4 || cores <= 4 ? 'low' : 'medium';
  return mem <= 4 || cores <= 4 ? 'medium' : 'high';
}
export function createAutoQuality(apply) {
  let warm = 6, t = 0, n = 0;
  return { pause() { warm = Math.max(warm, 2); t = n = 0; }, update(raw, level) { if (raw > 0.25) return this.pause(); if (warm > 0) { warm -= raw; return; } t += raw; n++; if (t < 4) return; const fps = n / t, i = QUALITY.indexOf(level); t = n = 0; if (fps < 32 && i > 0) { warm = 5; apply(QUALITY[i - 1]); } } };
}
