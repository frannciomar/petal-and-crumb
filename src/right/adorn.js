// ctx.build.adorn(item): um desenho por adorno, geometria guardada por modelo.
import * as THREE from 'three';
import { merge } from './geo.js'; import { template } from './templates.js'; import { dims } from './classify.js'; import { pasteMaterial } from './atlas.js';
export function adornBuilder(ctx) {
  const memo = new Map();
  return item => {
    const own = item.parts?.length > 0, low = ctx.settings.quality === 'low', key = (own ? JSON.stringify(item.parts) : item.type + '|' + item.color + '|' + (item.text || '')) + (low ? 'L' : ''); let r = memo.get(key);
    if (!r) { const parts = own ? item.parts : template(item, low), g = merge(parts, low ? 0 : own && parts.length < 8 ? 2 : 1, false), b = g.boundingBox; g.translate(own ? -(b.min.x + b.max.x) / 2 : 0, -b.min.y, own ? -(b.min.z + b.max.z) / 2 : 0); g.computeBoundingSphere(); g.computeBoundingBox(); delete g.userData.rest; r = { g, w: dims(g.boundingBox) }; if (memo.size > 60) memo.delete(memo.keys().next().value); memo.set(key, r); }
    const m = new THREE.Mesh(r.g, pasteMaterial(ctx)), o = new THREE.Group(); m.castShadow = m.receiveShadow = true; m.scale.setScalar((item.size || 0.5) / r.w); o.add(m); o.userData.adorn = item.id; return o;
  };
}
