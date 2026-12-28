import { createParticles } from './particles.js';
import { createStream } from './stream.js';
export function createFx(ctx) {
  const streams = new Set(), fx = { streams }, p = createParticles(ctx, ctx.stage.cfg.particles);
  return Object.assign(fx, { burst: p.burst, emitter: p.emitter, stream: o => createStream(ctx, o), setCap: p.setCap, get count() { return p.count; }, update(dt) { for (const s of streams) s.update(dt); p.update(dt); } });
}
