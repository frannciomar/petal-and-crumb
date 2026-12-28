import * as THREE from 'three';
import { INGREDIENTS } from '../data/catalog.js';
import { clamp, colorOf, visc, color, toHex, total } from './chem.js';
// Fio de líquido ou pó entre dois pontos (locais da estação), com som, respingos e poeira.
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
export function createPourer(L) {
  const { ctx, M } = L, fx = ctx.fx, liqM = M.batter({ color: '#ffffff', roughness: 0.16 }), powM = M.powder({ color: '#ffffff' });
  const liq = fx.stream({ material: liqM, visc: 0.4 }), thick = fx.stream({ material: liqM, visc: 0.95 }), pow = fx.stream({ material: powM, visc: 1 }), sLiq = ctx.audio.loop('pour'), sPow = ctx.audio.loop('powder'); let on = false, acc = 0;
  return {
    // from/to em coordenadas locais. flow 0..1. devolve true quando já alcança o destino
    run(from, to, { rgb, dry = false, thickness = 0.4, flow = 1, floor, puff = 0, fine = false }, dt) {
      ctx.nav.toWorld(from, 'left', A); ctx.nav.toWorld(to, 'left', B); const hex = toHex(rgb), f = Math.sqrt(clamp(flow)); acc += dt;
      const s = dry ? pow : thickness > 0.5 ? thick : liq; for (const o of [liq, thick, pow]) if (o !== s) o.off(); (dry ? powM : liqM).color.set(hex); s.set(A, B, (dry ? 0.055 : 0.05 + thickness * 0.06) * (0.35 + 0.65 * f) * (fine ? 0.45 : 1)); on = true;
      if (dry) { sPow.set(0.5 + f * 0.6, 0.9 + f * 0.2); sLiq.set(0); if (acc > 0.05) { acc = 0; fx.burst('sugar', C.copy(A).lerp(B, 0.6), 3, { color: hex, spread: 0.1, v: 0.16, up: 0, floor: B.y - 0.02 }); if (puff && s.landed && Math.random() < puff) fx.burst('flour', B, 2, { color: hex, spread: 0.3, v: 0.5 }); } }
      else { sLiq.set(0.25 + f * 0.75, 1.25 - thickness * 0.7); sPow.set(0); if (acc > 0.07 && s.landed && thickness < 0.35) { acc = 0; fx.burst('drop', B, 1, { color: hex, spread: 0.1, v: 0.5, up: 1.1, size: 0.035, floor: B.y - 0.05 }); } } void floor; return s.landed;
    },
    stop() { if (!on) return; on = false; liq.off(); thick.off(); pow.off(); sLiq.set(0); sPow.set(0); }
  };
}
export const isDryIng = id => ['powder', 'crystal', 'grain', 'sheet'].includes(INGREDIENTS[id].form);
export const mixLook = m => { const c = color(m); return { rgb: c, thickness: visc(m), dry: false, empty: total(m) < 0.6 }; };
export { colorOf };
