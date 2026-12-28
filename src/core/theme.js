// Personalização da cozinha: paletas de cor por parte (paredes, móveis, utensílios) e desenho do azulejo.
// 'era' = o visual original de cada época; qualquer outra paleta sobrepõe as cores.
// Uso: ctx.theme.paint(material, 'accent')  -> pinta e repinta sozinho quando o jogador troca.
//      ctx.theme.color('tile', '#fff')      -> cor atual do papel, ou o valor original.
//      ctx.events.on('theme', ...)          -> para texturas/canvas que precisam ser redesenhados.
export const PARTS = { wall: ['wall', 'tile', 'floor'], furniture: ['cabinet', 'counter', 'shelf'], tools: ['accent', 'utensil', 'metal', 'textile'] };
// desenho do azulejo: 'era' = o de cada época
export const SHAPES = ['era', 'brick', 'square', 'diamond', 'scale', 'hex'];
const pal = (id, pt, en, es, wall, tile, floor, cabinet, counter, shelf, accent, utensil, metal, textile) =>
  ({ id, name: { pt, en, es }, colors: { wall, tile, floor, cabinet, counter, shelf, accent, utensil, metal, textile } });
export const PALETTES = [
  { id: 'era', name: { pt: 'Original da época', en: 'Period original', es: 'Original de la época' }, colors: {} },
  pal('rose',    'Rosa',        'Rose',      'Rosa',       '#f6d3da', '#f3a9bd', '#d9b3a6', '#e98ba6', '#fbeff0', '#f7dde1', '#e8638c', '#f4a7bb', '#e3b09a', '#f8c6d3'),
  pal('mint',    'Menta',       'Mint',      'Menta',      '#dcefe4', '#a8dcc6', '#c9bfa8', '#79bfa4', '#f3f6f1', '#e4f1e9', '#4fa98a', '#9fd8c2', '#d8d2c4', '#bfe6d5'),
  pal('sky',     'Céu',         'Sky',       'Cielo',      '#dbe9f5', '#a9cbe8', '#c3b7a6', '#6f9fc9', '#f2f5f8', '#e2ecf5', '#3f7fb5', '#9cc3e6', '#cfd6dc', '#c3dbef'),
  pal('lilac',   'Lilás',       'Lilac',     'Lila',       '#e8ddf2', '#c5afe0', '#bfae9f', '#9a7cbe', '#f5f1f8', '#ebe2f3', '#7f5aa8', '#c2a8de', '#d9c3b0', '#d8c8ea'),
  pal('sun',     'Baunilha',    'Vanilla',   'Vainilla',   '#f8ecc8', '#f4d680', '#c49a6c', '#e3b443', '#fbf6e8', '#f4e7bf', '#d98e1f', '#f1cd66', '#d9a548', '#f9e2a0'),
  pal('peach',   'Pêssego',     'Peach',     'Durazno',    '#fbe3d2', '#f7bf9f', '#c9a183', '#e79a76', '#fbf3ec', '#f9e2d3', '#dc6f4a', '#f4b496', '#d9a06a', '#fad2bc'),
  pal('candy',   'Algodão-doce','Cotton candy','Algodón de azúcar', '#fbe6ee', '#b9e3e6', '#dcc6bd', '#f2a5c0', '#fdf7f8', '#fbe9ef', '#ee6f9d', '#a5dbe0', '#e8c1a8', '#fbd0dd'),
  pal('cherry',  'Cereja',      'Cherry',    'Cereza',     '#f4e4de', '#c8334a', '#8d5b43', '#a81f36', '#f7f1ec', '#ecd9d2', '#c3172f', '#d94458', '#cdc9c3', '#e7a3ab'),
  pal('sage',    'Sálvia',      'Sage',      'Salvia',     '#ecebdd', '#b9c4a3', '#a98d6b', '#7f9071', '#f5f3ea', '#c9b48f', '#6a7f57', '#b6c49f', '#c9a86a', '#d6dcc4'),
  pal('ocean',   'Oceano',      'Ocean',     'Océano',     '#d7e6e6', '#2f7f8c', '#b39b7f', '#1f5b6b', '#f1f4f2', '#d9c7a8', '#1c7c8c', '#5fb0b8', '#d8b26a', '#a9d3d4'),
  pal('cocoa',   'Chocolate',   'Chocolate', 'Chocolate',  '#d9c2a8', '#8a5a3c', '#5b3b2a', '#4a2c1d', '#efe3d3', '#6b432c', '#b06a3b', '#9a6a4a', '#c7955a', '#cfae8c'),
  pal('night',   'Noite e ouro','Night gold','Noche y oro','#2f3550', '#232840', '#3a3338', '#1e2238', '#e9e4da', '#2b304a', '#c9a043', '#39405f', '#d9a548', '#4a5275'),
  pal('ink',     'Preto e branco','Black and white','Blanco y negro', '#f0efec', '#f7f6f3', '#4b4a49', '#2a2a2c', '#f4f3f0', '#39383a', '#1f1f21', '#e9e8e5', '#c9c8c5', '#d9d8d4'),
  pal('pearl',   'Pérola',      'Pearl',     'Perla',      '#f5f2ec', '#ffffff', '#cbbfae', '#ebe6dc', '#f8f6f2', '#f1ede5', '#c9a86a', '#f4efe6', '#d9bd8a', '#eee7da')
];
const byId = Object.fromEntries(PALETTES.map(p => [p.id, p]));
const partOf = role => Object.keys(PARTS).find(k => PARTS[k].includes(role));

export function createTheme(ctx) {
  const D = ctx.save.data, painted = new Map(), choice = D.theme = { wall: 'era', furniture: 'era', tools: 'era', shape: 'era', ...D.theme };
  for (const k in PARTS) if (!byId[choice[k]]) choice[k] = 'era'; if (!SHAPES.includes(choice.shape)) choice.shape = 'era';
  const color = (role, fallback) => byId[choice[partOf(role)]]?.colors[role] ?? fallback;
  const apply = () => { for (const [m, o] of painted) m.color.set(color(o.role, o.base)); };
  return {
    PALETTES, PARTS, SHAPES, color,
    get choice() { return { ...choice }; },
    paint(material, role) {
      const old = painted.get(material), base = old?.base ?? '#' + material.color.getHexString();
      painted.set(material, { role, base }); material.color.set(color(role, base));
      if (!old) material.addEventListener('dispose', () => painted.delete(material));
      return material;
    },
    // part: 'wall' | 'furniture' | 'tools' | 'all' | 'shape' (desenho do azulejo)
    set(part, id) {
      if (part === 'shape') { if (!SHAPES.includes(id)) return; choice.shape = id; }
      else { if (!byId[id]) return; for (const k of part === 'all' ? Object.keys(PARTS) : [part]) if (k in PARTS) choice[k] = id; }
      apply(); ctx.save.touch(); ctx.events.emit('theme', { ...choice });
    },
    apply
  };
}
