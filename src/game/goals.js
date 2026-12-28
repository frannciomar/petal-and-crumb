// Combos, pontos, conquistas e desafios. Tudo escuta os eventos do contrato por um só comparador (match).
import { describe } from '../data/catalog.js';
const at = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
const has = (v, want) => Array.isArray(want) ? want.includes(v) : Array.isArray(v) ? v.includes(want) : v === want;
// done = { ev, if: { campo ou 'item.type': valor | [valores] }, or, q: mínimo, min: { campo: n }, times, uniq: campo }
export function match(done, name, d) {
  if (!done || done.ev !== name) return false; if (done.q && (d.q ?? 1) < done.q) return false;
  const all = c => Object.keys(c || {}).every(k => has(at(d, k), c[k])); if (!(all(done.if) || (done.or && all(done.or)))) return false;
  for (const k in done.min || {}) if (!(at(d, k) >= done.min[k])) return false; return true;
}
const A = (id, icon, n, how, done, gift) => ({ id, icon, n, how, done, gift });
export const ACHIEVEMENTS = [
  A('first_cake', 'cake', ['Primeiro bolo', 'Primer pastel', 'First cake'], ['Termine um bolo.', 'Termina un pastel.', 'Finish a cake.'], { ev: 'cake:finish' }, 'cover.sage'),
  A('golden_hour', 'oven', ['Hora dourada', 'Hora dorada', 'Golden hour'], ['Tire uma massa do forno no ponto perfeito.', 'Saca una masa del horno en su punto perfecto.', 'Take a cake out of the oven at the perfect moment.'], { ev: 'bake:out', if: { state: 'perfect' } }, 'equip.rotarywhisk'),
  A('patience', 'glass', ['Paciência de confeiteiro', 'Paciencia de pastelero', 'A baker’s patience'], ['Asse 3 massas no ponto perfeito. Libera a ampulheta, que salta no tempo.', 'Hornea 3 masas en su punto perfecto. Libera el reloj de arena, que salta en el tiempo.', 'Bake 3 cakes to perfection. Unlocks the hourglass that jumps through time.'], { ev: 'bake:out', if: { state: 'perfect' }, times: 3 }, 'time_skip'),
  A('charcoal', 'fire', ['Carvão gourmet', 'Carbón gourmet', 'Gourmet charcoal'], ['Queime uma massa. Acontece com todo mundo.', 'Quema una masa. Le pasa a cualquiera.', 'Burn a cake. It happens to everyone.'], { ev: 'bake:out', if: { state: 'burnt' } }),
  A('clouds', 'whisk', ['Braço de nuvem', 'Brazo de nube', 'Cloud maker'], ['Aere 5 massas ou cremes com nota 80 ou mais.', 'Monta 5 masas o cremas con nota 80 o más.', 'Whip 5 batters or creams with a score of 80 or more.'], { ev: 'tech', if: { id: 'whip' }, q: 0.8, times: 5 }, 'equip.wirewhisk'),
  A('amber', 'drop', ['Âmbar líquido', 'Ámbar líquido', 'Liquid amber'], ['Faça um caramelo com nota 80 ou mais.', 'Haz un caramelo con nota 80 o más.', 'Make caramel with a score of 80 or more.'], { ev: 'tech', if: { id: 'caramel' }, q: 0.8 }, 'equip.thermometer'),
  A('snap', 'drop', ['Estalo perfeito', 'Chasquido perfecto', 'Perfect snap'], ['Tempere chocolate com nota 80 ou mais.', 'Atempera chocolate con nota 80 o más.', 'Temper chocolate with a score of 80 or more.'], { ev: 'tech', if: { id: 'temper' }, q: 0.8 }),
  A('ice_rink', 'spatula', ['Pista de patinação', 'Pista de patinaje', 'Ice rink'], ['Alise 3 coberturas com nota 85 ou mais.', 'Alisa 3 coberturas con nota 85 o más.', 'Smooth 3 coatings with a score of 85 or more.'], { ev: 'tech', if: { id: 'smooth' }, q: 0.85, times: 3 }, 'equip.scraper'),
  A('steady_hand', 'bag', ['Pulso firme', 'Pulso firme', 'Steady hand'], ['Faça 50 traços de bico.', 'Haz 50 trazos con manga.', 'Pipe 50 strokes.'], { ev: 'pipe:stroke', times: 50 }, 'nozzle.grass'),
  A('petals', 'flower', ['Chuva de pétalas', 'Lluvia de pétalos', 'Petal rain'], ['Modele 60 pétalas.', 'Modela 60 pétalos.', 'Shape 60 petals.'], { ev: 'petal:done', times: 60 }, 'adorn.peony'),
  A('botanist', 'flower', ['Botânica de açúcar', 'Botánica de azúcar', 'Sugar botanist'], ['Crie 6 tipos de adorno.', 'Crea 6 tipos de adorno.', 'Create 6 kinds of decoration.'], { ev: 'adorn:done', uniq: 'item.type', times: 6 }, 'cover.rose'),
  A('rhythm', 'star', ['No ritmo', 'Al ritmo', 'In rhythm'], ['Faça um combo de 5 técnicas.', 'Haz un combo de 5 técnicas.', 'Chain a combo of 5 techniques.'], { ev: 'combo', min: { n: 5 } }),
  A('symphony', 'star', ['Sinfonia', 'Sinfonía', 'Symphony'], ['Faça um combo de 15 técnicas.', 'Haz un combo de 15 técnicas.', 'Chain a combo of 15 techniques.'], { ev: 'combo', min: { n: 15 } }, 'sprinkle.goldleaf'),
  A('juggler', 'glass', ['Três panelas', 'Tres ollas', 'Three pots'], ['Tenha 3 esperas em andamento ao mesmo tempo.', 'Ten 3 esperas en marcha al mismo tiempo.', 'Have 3 waits running at the same time.'], { ev: 'game:busy', min: { n: 3 } }, 'cover.navy'),
  A('masterpiece', 'cake', ['Obra-prima', 'Obra maestra', 'Masterpiece'], ['Termine uma receita com nota 90 ou mais.', 'Termina una receta con nota 90 o más.', 'Finish a recipe with a score of 90 or more.'], { ev: 'job:done', min: { score: 90 } }, 'cover.gold'),
  A('vows', 'ring', ['Sim, aceito', 'Sí, quiero', 'I do'], ['Termine um bolo de casamento com nota 70 ou mais.', 'Termina un pastel de boda con nota 70 o más.', 'Finish a wedding cake with a score of 70 or more.'], { ev: 'job:done', if: { 'recipe.occasions': 'wedding' }, min: { score: 70 } }, 'nozzle.russian'),
  A('repertoire', 'book', ['Repertório', 'Repertorio', 'Repertoire'], ['Termine 10 receitas diferentes.', 'Termina 10 recetas distintas.', 'Finish 10 different recipes.'], { ev: 'job:done', uniq: 'recipe.id', times: 10 }, 'cover.forest'),
  A('dares', 'trophy', ['Topo tudo', 'Me atrevo a todo', 'Up for anything'], ['Cumpra 10 desafios.', 'Cumple 10 desafíos.', 'Complete 10 challenges.'], { ev: 'dare:done', times: 10 }),
  A('time_travel', 'column', ['Viagem no tempo', 'Viaje en el tiempo', 'Time traveller'], ['Conclua todos os capítulos da HISTÓRIA.', 'Completa todos los capítulos de HISTORIA.', 'Complete every STORY chapter.'], { ev: 'chapter:done', uniq: 'era', times: 8 }, 'cover.midnight')
];
export const COVERS = { wine: '#6d2f2a', sage: '#5f7461', rose: '#a8606a', navy: '#2c3f5e', gold: '#a27a2e', forest: '#2f4d38', midnight: '#26203a' };
export const COVER_NAMES = { wine: ['Vinho', 'Vino', 'Wine'], sage: ['Sálvia', 'Salvia', 'Sage'], rose: ['Rosa', 'Rosa', 'Rose'], navy: ['Marinho', 'Marino', 'Navy'], gold: ['Mel', 'Miel', 'Honey'], forest: ['Floresta', 'Bosque', 'Forest'], midnight: ['Meia-noite', 'Medianoche', 'Midnight'] };
export const giftName = g => g?.startsWith('cover.') ? COVER_NAMES[g.slice(6)] : describe(g)?.n;
const D = (id, era, pts, n, done) => ({ id, era, pts, n, done });
export const DARES = [
  D('d_whip', 2, 300, ['Aere 3 vezes com nota 75 ou mais.', 'Monta 3 veces con nota 75 o más.', 'Whip 3 times with a score of 75 or more.'], { ev: 'tech', if: { id: 'whip' }, q: 0.75, times: 3 }),
  D('d_fold', 0, 250, ['Incorpore 2 vezes com nota 75 ou mais.', 'Incorpora 2 veces con nota 75 o más.', 'Fold twice with a score of 75 or more.'], { ev: 'tech', if: { id: 'fold' }, q: 0.75, times: 2 }),
  D('d_eggs', 0, 200, ['Quebre 6 ovos.', 'Casca 6 huevos.', 'Crack 6 eggs.'], { ev: 'tech', if: { id: 'crack' }, times: 6 }),
  D('d_weigh', 0, 250, ['Acerte o peso 5 vezes (nota 85 ou mais).', 'Acierta el peso 5 veces (nota 85 o más).', 'Hit the weight 5 times (85 or more).'], { ev: 'tech', if: { id: 'weigh' }, q: 0.85, times: 5 }),
  D('d_bake', 0, 400, ['Tire uma massa no ponto perfeito.', 'Saca una masa en su punto perfecto.', 'Take out one perfect bake.'], { ev: 'bake:out', if: { state: 'perfect' } }),
  D('d_combo', 0, 350, ['Faça um combo de 6.', 'Haz un combo de 6.', 'Reach a combo of 6.'], { ev: 'combo', min: { n: 6 } }),
  D('d_combo10', 3, 600, ['Faça um combo de 10.', 'Haz un combo de 10.', 'Reach a combo of 10.'], { ev: 'combo', min: { n: 10 } }),
  D('d_petal', 1, 350, ['Modele 8 pétalas com nota 75 ou mais.', 'Modela 8 pétalos con nota 75 o más.', 'Shape 8 petals with a score of 75 or more.'], { ev: 'petal:done', q: 0.75, times: 8 }),
  D('d_adorn', 1, 400, ['Crie 3 adornos.', 'Crea 3 adornos.', 'Create 3 decorations.'], { ev: 'adorn:done', times: 3 }),
  D('d_frill', 1, 300, ['Frise 4 bordas de pétala.', 'Riza 4 bordes de pétalo.', 'Frill 4 petal edges.'], { ev: 'tech', if: { id: 'frill' }, times: 4 }),
  D('d_paint', 1, 300, ['Pinte 3 peças.', 'Pinta 3 piezas.', 'Paint 3 pieces.'], { ev: 'tech', if: { id: 'paint' }, times: 3 }),
  D('d_smooth', 2, 450, ['Alise uma cobertura com nota 85 ou mais.', 'Alisa una cobertura con nota 85 o más.', 'Smooth a coating with a score of 85 or more.'], { ev: 'tech', if: { id: 'smooth' }, q: 0.85 }),
  D('d_level', 0, 250, ['Nivele 2 camadas.', 'Nivela 2 capas.', 'Level 2 layers.'], { ev: 'tech', if: { id: 'level' }, times: 2 }),
  D('d_stack', 1, 300, ['Empilhe 3 camadas com nota 70 ou mais.', 'Apila 3 capas con nota 70 o más.', 'Stack 3 layers with a score of 70 or more.'], { ev: 'tech', if: { id: 'stack' }, q: 0.7, times: 3 }),
  D('d_pipe', 4, 350, ['Faça 12 traços de bico com nota 70 ou mais.', 'Haz 12 trazos de manga con nota 70 o más.', 'Pipe 12 strokes with a score of 70 or more.'], { ev: 'pipe:stroke', q: 0.7, times: 12 }),
  D('d_noz', 5, 450, ['Use 3 bicos diferentes.', 'Usa 3 boquillas distintas.', 'Use 3 different piping tips.'], { ev: 'pipe:stroke', uniq: 'nozzle', times: 3 }),
  D('d_drip', 4, 450, ['Faça um efeito drip com nota 70 ou mais.', 'Haz un efecto goteo con nota 70 o más.', 'Make a drip effect with a score of 70 or more.'], { ev: 'tech', if: { id: 'drip' }, q: 0.7 }),
  D('d_caramel', 3, 450, ['Acerte o ponto do caramelo (nota 75 ou mais).', 'Acierta el punto del caramelo (75 o más).', 'Nail the caramel (75 or more).'], { ev: 'tech', if: { id: 'caramel' }, q: 0.75 }),
  D('d_glaze', 0, 350, ['Glace um bolo com nota 70 ou mais.', 'Glasea un pastel con nota 70 o más.', 'Glaze a cake with a score of 70 or more.'], { ev: 'tech', if: { id: 'glaze' }, q: 0.7 }),
  D('d_finish', 0, 500, ['Termine uma receita com nota 60 ou mais.', 'Termina una receta con nota 60 o más.', 'Finish a recipe with a score of 60 or more.'], { ev: 'job:done', min: { score: 60 } }),
  D('d_soak', 4, 200, ['Umedeça 2 camadas.', 'Humedece 2 capas.', 'Soak 2 layers.'], { ev: 'tech', if: { id: 'soak' }, times: 2 })
];
export const RANKS = [[0, ['Aprendiz', 'Aprendiz', 'Apprentice']], [2500, ['Ajudante de cozinha', 'Ayudante de cocina', 'Kitchen hand']], [8000, ['Confeitaria de bairro', 'Pastelería de barrio', 'Neighbourhood baker']], [20000, ['Chef de confeitaria', 'Chef de pastelería', 'Pastry chef']], [45000, ['Mestre confeiteiro', 'Maestro pastelero', 'Master baker']], [90000, ['Lenda do açúcar', 'Leyenda del azúcar', 'Sugar legend']]];
export const rankOf = p => RANKS.filter(r => p >= r[0]).pop();
// contagem de um objetivo, guardada em bag[id]: número ou lista de valores únicos
function bump(bag, g, name, d) {
  if (!match(g.done, name, d)) return false; const need = g.done.times || 1;
  if (g.done.uniq) { const v = String(at(d, g.done.uniq)), l = Array.isArray(bag[g.id]) ? bag[g.id] : bag[g.id] = []; if (!l.includes(v)) l.push(v); return l.length >= need; }
  return (bag[g.id] = (bag[g.id] || 0) + 1) >= need;
}
export const progressOf = (bag, g) => { const v = bag[g.id]; return Math.min(g.done.times || 1, Array.isArray(v) ? v.length : v || 0); };
export function createGoals(ctx, st) {
  const { events, progress } = ctx, api = { combo: 0, mult: 1, left: 0 }, WINDOW = 75;
  const add = (n, src) => { n = Math.round(n); if (!n) return; st.total += n; if (st.job) st.job.points = (st.job.points || 0) + n; ctx.save.touch(); events.emit('score', { add: n, total: st.total, src }); };
  const drop = () => { if (api.combo > 2) events.emit('combo', { n: 0, mult: 1, lost: api.combo }); api.combo = 0; api.mult = 1; api.left = 0; };
  let lastKey = '', same = 0;
  function tech(d) {
    // repetir a mesma técnica sem parar rende cada vez menos: variedade é que faz o combo
    same = d.id === lastKey ? same + 1 : 0; lastKey = d.id; const fresh = Math.max(0.15, 1 - same * 0.12);
    if (d.q >= 0.6) { if (same < 4) api.combo++; api.left = WINDOW; } else if (d.q < 0.35) drop();
    api.mult = Math.min(5, 1 + Math.floor(api.combo / 3) * 0.5); if (d.q >= 0.6 && same < 4 && api.combo > 1) events.emit('combo', { n: api.combo, mult: api.mult }); st.bestCombo = Math.max(st.bestCombo, api.combo);
    add(100 * d.q * api.mult * fresh, 'tech');
  }
  const pool = () => DARES.filter(d => progress.mode === 'creator' || d.era <= Math.max(progress.storyEra, 0));
  // três desafios por vez; cumprido um, entra outro que ainda não esteja na lista
  function deal() { const live = st.dares.filter(id => pool().some(d => d.id === id)); st.dares.length = 0; st.dares.push(...live); let seed = Math.floor(ctx.clock.now() / 864e5) + st.daresDone * 7; const p = pool().filter(d => !st.dares.includes(d.id) && d.id !== st.lastDare); while (st.dares.length < 3 && p.length) { const [d] = p.splice(seed++ * 31 % p.length, 1); st.dares.push(d.id); st.dareBag[d.id] = 0; } ctx.save.touch(); }
  function check(name, d) {
    if (name.startsWith('input') || name.startsWith('nav') || name === 'score') return;
    for (const a of ACHIEVEMENTS) if (!st.ach[a.id] && bump(st.achBag, a, name, d)) { st.ach[a.id] = ctx.clock.now(); ctx.save.touch(); if (a.gift) progress.unlock(a.gift, 'ach.' + a.id); add(500, 'ach'); events.emit('ach', { id: a.id, def: a }); }
    for (const id of [...st.dares]) { const g = DARES.find(x => x.id === id); if (g && bump(st.dareBag, g, name, d)) { st.dares.splice(st.dares.indexOf(id), 1); st.lastDare = id; st.daresDone++; add(g.pts, 'dare'); events.emit('dare:done', { id, def: g }); deal(); } }
  }
  events.on('tech', tech); events.on('petal:done', d => add(25 * (d.q ?? 0.5) * api.mult, 'petal')); events.on('pipe:stroke', d => add(20 * (d.q ?? 0.5) * api.mult, 'pipe'));
  events.on('task:start', () => events.emit('game:busy', { n: ctx.tasks.list(t => !t.done).length }));
  events.on('*', check); events.on('mode', deal); events.on('era', deal);
  return Object.assign(api, { add, deal, drop, update(dt) { if (api.left > 0 && !ctx.job?.waiting && (api.left -= dt) <= 0) drop(); } });
}
