// CATÁLOGO COMPARTILHADO. Os ids daqui são a língua comum entre as estações, as receitas e o save.
// n = [pt, es, en]. era = índice em ERAS a partir da qual existe no modo HISTÓRIA. prize: só com unlock().
// Datas históricas são marcos aproximados; o agente D confere e ajusta no livro.
export const ERAS = [
  { id: 'antiquity',   n: ['Antiguidade', 'Antigüedad', 'Antiquity'], from: -500 },
  { id: 'medieval',    n: ['Idade Média', 'Edad Media', 'Middle Ages'], from: 1100 },
  { id: 'renaissance', n: ['Renascimento', 'Renacimiento', 'Renaissance'], from: 1500 },
  { id: 'c18',         n: ['Século XVIII', 'Siglo XVIII', '18th century'], from: 1700 },
  { id: 'c19',         n: ['Século XIX', 'Siglo XIX', '19th century'], from: 1800 },
  { id: 'early20',     n: ['Início do século XX', 'Inicios del siglo XX', 'Early 20th century'], from: 1900 },
  { id: 'mid20',       n: ['Meados do século XX', 'Mediados del siglo XX', 'Mid 20th century'], from: 1945 },
  { id: 'today',       n: ['Atualidade', 'Actualidad', 'Today'], from: 1990 }
];
export const OCCASIONS = {
  birthday: { n: ['Aniversário', 'Cumpleaños', 'Birthday'] }, wedding: { n: ['Casamento', 'Boda', 'Wedding'] },
  baby: { n: ['Chá de bebê', 'Baby shower', 'Baby shower'] }, graduation: { n: ['Formatura', 'Graduación', 'Graduation'] },
  anniversary: { n: ['Bodas', 'Aniversario de bodas', 'Anniversary'] }, christmas: { n: ['Natal', 'Navidad', 'Christmas'] },
  easter: { n: ['Páscoa', 'Pascua', 'Easter'] }, quince: { n: ['Festa de 15 anos', 'Quinceañera', 'Quinceañera'] },
  tea: { n: ['Chá da tarde', 'Té de la tarde', 'Afternoon tea'] }, feast: { n: ['Banquete', 'Banquete', 'Feast'] }
};
// Composição por 100 g (aproximada): w água, f gordura, p proteína, s açúcar, a amido. rho = g/ml.
// form: como aparece e se comporta ao despejar. act: papel químico.
const I = (pt, es, en, era, color, form, rho, [w, f, p, s, a], act = [], o = {}) => ({ n: [pt, es, en], era, color, form, rho, w, f, p, s, a, act, ...o });
export const INGREDIENTS = {
  flour:       I('Farinha de trigo', 'Harina de trigo', 'Wheat flour', 0, '#f4ead6', 'powder', 0.53, [13, 1, 10, 1, 73], ['gluten']),
  cakeflour:   I('Farinha para bolos', 'Harina floja', 'Cake flour', 5, '#f9f3e4', 'powder', 0.48, [13, 1, 8, 1, 76], ['gluten']),
  almondflour: I('Farinha de amêndoas', 'Harina de almendra', 'Almond flour', 1, '#e8d3ad', 'powder', 0.45, [5, 50, 21, 4, 7]),
  semolina:    I('Semolina', 'Sémola', 'Semolina', 0, '#ecd58c', 'grain', 0.7, [12, 1, 12, 1, 72], ['gluten']),
  cornstarch:  I('Amido de milho', 'Almidón de maíz', 'Cornstarch', 4, '#fbfaf5', 'powder', 0.6, [11, 0, 0, 0, 88]),
  honey:       I('Mel', 'Miel', 'Honey', 0, '#d8901c', 'syrup', 1.42, [17, 0, 0, 82, 0], ['acid', 'hygro']),
  sugar:       I('Açúcar', 'Azúcar', 'Sugar', 1, '#ffffff', 'crystal', 0.85, [0, 0, 0, 100, 0]),
  brownsugar:  I('Açúcar mascavo', 'Azúcar moreno', 'Brown sugar', 1, '#a9713a', 'crystal', 0.8, [2, 0, 0, 96, 0], ['acid', 'hygro']),
  icingsugar:  I('Açúcar de confeiteiro', 'Azúcar glas', 'Icing sugar', 2, '#ffffff', 'powder', 0.56, [0, 0, 0, 97, 3]),
  glucose:     I('Xarope de glicose', 'Jarabe de glucosa', 'Glucose syrup', 4, '#f3efe2', 'syrup', 1.4, [20, 0, 0, 80, 0], ['hygro']),
  eggs:        I('Ovos', 'Huevos', 'Eggs', 0, '#e8b98c', 'egg', 1.03, [76, 10, 13, 1, 0], ['foam', 'emul', 'set'], { unit: 50 }),
  eggwhites:   I('Claras', 'Claras', 'Egg whites', 2, '#f6f0d2', 'liquid', 1.03, [88, 0, 11, 1, 0], ['foam', 'set'], { unit: 33 }),
  yolks:       I('Gemas', 'Yemas', 'Egg yolks', 2, '#f2a516', 'liquid', 1.03, [50, 30, 16, 1, 0], ['emul', 'set'], { unit: 17 }),
  butter:      I('Manteiga', 'Mantequilla', 'Butter', 1, '#f7dc83', 'solid', 0.91, [16, 81, 1, 0, 0], ['cream'], { melt: 32 }),
  oil:         I('Óleo', 'Aceite', 'Oil', 0, '#e3b93a', 'liquid', 0.92, [0, 100, 0, 0, 0]),
  milk:        I('Leite', 'Leche', 'Milk', 0, '#fdfaf1', 'liquid', 1.03, [88, 3, 3, 5, 0]),
  buttermilk:  I('Leitelho', 'Suero de mantequilla', 'Buttermilk', 1, '#faf3df', 'liquid', 1.03, [90, 1, 3, 5, 0], ['acid']),
  cream:       I('Creme de leite fresco', 'Nata para montar', 'Heavy cream', 1, '#fffbee', 'liquid', 0.99, [58, 36, 2, 3, 0], ['foam']),
  condensed:   I('Leite condensado', 'Leche condensada', 'Condensed milk', 4, '#f8e6b8', 'syrup', 1.3, [27, 8, 8, 55, 0]),
  creamcheese: I('Cream cheese', 'Queso crema', 'Cream cheese', 4, '#fffaf0', 'solid', 1.0, [55, 34, 6, 4, 0], ['acid']),
  water:       I('Água', 'Agua', 'Water', 0, '#dff0f5', 'liquid', 1.0, [100, 0, 0, 0, 0]),
  yeast:       I('Fermento natural', 'Levadura natural', 'Yeast leaven', 0, '#d9c39a', 'liquid', 1.0, [60, 1, 6, 2, 28], ['leaven_bio']),
  soda:        I('Bicarbonato de sódio', 'Bicarbonato de sodio', 'Baking soda', 4, '#ffffff', 'powder', 0.95, [0, 0, 0, 0, 0], ['base']),
  baking:      I('Fermento químico', 'Polvo de hornear', 'Baking powder', 4, '#fdfdfb', 'powder', 0.9, [5, 0, 0, 0, 28], ['leaven_chem']),
  tartar:      I('Cremor tártaro', 'Crémor tártaro', 'Cream of tartar', 4, '#ffffff', 'powder', 0.95, [2, 0, 0, 0, 0], ['acid', 'stab']),
  lemon:       I('Limão', 'Limón', 'Lemon', 1, '#f7d62f', 'fruit', 1.02, [89, 0, 1, 3, 0], ['acid']),
  salt:        I('Sal', 'Sal', 'Salt', 0, '#ffffff', 'crystal', 1.2, [0, 0, 0, 0, 0]),
  gelatin:     I('Gelatina', 'Gelatina', 'Gelatin', 4, '#f1e2b4', 'sheet', 0.7, [12, 0, 86, 0, 0], ['gel']),
  cocoa:       I('Cacau em pó', 'Cacao en polvo', 'Cocoa powder', 4, '#4b2615', 'powder', 0.45, [3, 14, 20, 2, 45], ['acid']),
  darkchoc:    I('Chocolate amargo', 'Chocolate negro', 'Dark chocolate', 4, '#3a1c10', 'solid', 1.25, [1, 38, 6, 38, 10], [], { melt: 32 }),
  milkchoc:    I('Chocolate ao leite', 'Chocolate con leche', 'Milk chocolate', 5, '#7a4425', 'solid', 1.25, [1, 32, 7, 52, 5], [], { melt: 30 }),
  whitechoc:   I('Chocolate branco', 'Chocolate blanco', 'White chocolate', 6, '#f7e9c6', 'solid', 1.25, [1, 33, 6, 58, 0], [], { melt: 28 }),
  vanilla:     I('Baunilha', 'Vainilla', 'Vanilla', 2, '#3b2314', 'liquid', 0.95, [55, 0, 0, 10, 0], ['aroma']),
  cinnamon:    I('Canela', 'Canela', 'Cinnamon', 0, '#a65c2a', 'powder', 0.56, [10, 1, 4, 2, 50], ['aroma']),
  rosewater:   I('Água de rosas', 'Agua de rosas', 'Rose water', 1, '#f7dfe0', 'liquid', 1.0, [100, 0, 0, 0, 0], ['aroma']),
  strawberry:  I('Morangos', 'Fresas', 'Strawberries', 3, '#d4212c', 'fruit', 0.6, [91, 0, 1, 5, 0], ['acid']),
  raspberry:   I('Framboesas', 'Frambuesas', 'Raspberries', 2, '#c91f4b', 'fruit', 0.55, [86, 1, 1, 4, 0], ['acid']),
  cherry:      I('Cerejas', 'Cerezas', 'Cherries', 1, '#8e1020', 'fruit', 0.65, [82, 0, 1, 13, 0]),
  passion:     I('Maracujá', 'Maracuyá', 'Passion fruit', 3, '#f1a91b', 'fruit', 1.05, [73, 1, 2, 11, 0], ['acid']),
  coconut:     I('Coco ralado', 'Coco rallado', 'Grated coconut', 3, '#fffdf6', 'grain', 0.35, [40, 34, 3, 6, 0]),
  carrot:      I('Cenoura', 'Zanahoria', 'Carrot', 3, '#ee7a1f', 'grain', 0.55, [88, 0, 1, 5, 1]),
  walnuts:     I('Nozes', 'Nueces', 'Walnuts', 0, '#a87545', 'grain', 0.5, [4, 65, 15, 3, 0]),
  driedfruit:  I('Frutas secas', 'Frutas secas', 'Dried fruit', 0, '#6b3420', 'grain', 0.65, [20, 0, 3, 62, 0], ['hygro']),
  gumtex:      I('Goma tragacanto', 'Goma tragacanto', 'Gum tragacanth', 2, '#efe6cf', 'powder', 0.6, [10, 0, 0, 0, 0], ['gum']),
  colorgel:    I('Corante em gel', 'Colorante en gel', 'Gel food colour', 6, '#e0457b', 'syrup', 1.2, [50, 0, 0, 30, 0], ['color'])
};
// Massas: T em °C, min = minutos de forno para um disco r=1 (20 cm). air = de onde vem o volume.
export const BATTERS = {
  honeycake:  { n: ['Bolo de mel', 'Pastel de miel', 'Honey cake'], era: 0, color: '#a8672a', T: 160, min: 40, air: 'none', h: 0.32 },
  fruitcake:  { n: ['Bolo de frutas', 'Pastel de frutas', 'Fruit cake'], era: 1, color: '#6e3c1f', T: 150, min: 75, air: 'yeast', h: 0.45 },
  biscuit:    { n: ['Pão de ló', 'Bizcocho', 'Sponge cake'], era: 2, color: '#f0cd84', T: 175, min: 28, air: 'egg', h: 0.5 },
  genoise:    { n: ['Génoise', 'Genovesa', 'Génoise'], era: 3, color: '#ecc67c', T: 175, min: 25, air: 'egg', h: 0.48 },
  pound:      { n: ['Bolo de manteiga', 'Bizcocho de mantequilla', 'Pound cake'], era: 3, color: '#e9bd62', T: 170, min: 45, air: 'cream', h: 0.5 },
  victoria:   { n: ['Victoria sponge', 'Victoria sponge', 'Victoria sponge'], era: 4, color: '#edc673', T: 180, min: 25, air: 'chem', h: 0.5 },
  chocolate:  { n: ['Bolo de chocolate', 'Pastel de chocolate', 'Chocolate cake'], era: 4, color: '#3d1d10', T: 175, min: 32, air: 'chem', h: 0.52 },
  angel:      { n: ['Angel food', 'Pastel de ángel', 'Angel food cake'], era: 4, color: '#fbf3df', T: 170, min: 40, air: 'egg', h: 0.62 },
  carrot:     { n: ['Bolo de cenoura', 'Pastel de zanahoria', 'Carrot cake'], era: 5, color: '#c97a2f', T: 175, min: 38, air: 'chem', h: 0.5 },
  chiffon:    { n: ['Chiffon', 'Chiffon', 'Chiffon cake'], era: 6, color: '#f5d98c', T: 165, min: 45, air: 'egg', h: 0.65 },
  redvelvet:  { n: ['Red velvet', 'Red velvet', 'Red velvet'], era: 6, color: '#8f1521', T: 175, min: 30, air: 'chem', h: 0.5 },
  joconde:    { n: ['Joconde', 'Gioconda', 'Joconde'], era: 4, color: '#e6c084', T: 220, min: 9, air: 'egg', h: 0.16 }
};
// Cremes. use: fill recheia, coat cobre, pipe confeita, glaze escorre. set = temperatura (°C) em que firma.
export const CREAMS = {
  honeyglaze:   { n: ['Calda de mel', 'Glaseado de miel', 'Honey glaze'], era: 0, color: '#c67c18', use: ['glaze', 'fill'], set: 18, gloss: 0.9 },
  whipped:      { n: ['Chantilly', 'Nata montada', 'Whipped cream'], era: 2, color: '#fffdf6', use: ['fill', 'coat', 'pipe'], set: 6, gloss: 0.25 },
  jam:          { n: ['Geleia', 'Mermelada', 'Jam'], era: 1, color: '#a3152c', use: ['fill'], set: 30, gloss: 0.95 },
  custard:      { n: ['Creme de confeiteiro', 'Crema pastelera', 'Pastry cream'], era: 2, color: '#f6d98a', use: ['fill'], set: 10, gloss: 0.5 },
  icing:        { n: ['Glacê de açúcar', 'Glaseado de azúcar', 'Sugar icing'], era: 3, color: '#ffffff', use: ['glaze', 'coat'], set: 25, gloss: 0.6 },
  meringue:     { n: ['Merengue', 'Merengue', 'Meringue'], era: 3, color: '#ffffff', use: ['coat', 'pipe'], set: 40, gloss: 0.45 },
  royal:        { n: ['Glacê real', 'Glasa real', 'Royal icing'], era: 4, color: '#ffffff', use: ['coat', 'pipe'], set: 40, gloss: 0.3 },
  buttercream:  { n: ['Buttercream', 'Crema de mantequilla', 'Buttercream'], era: 4, color: '#fff2d6', use: ['fill', 'coat', 'pipe'], set: 18, gloss: 0.3 },
  swissmeringue:{ n: ['Buttercream suíço', 'Buttercream suizo', 'Swiss meringue buttercream'], era: 5, color: '#fffaf0', use: ['fill', 'coat', 'pipe'], set: 18, gloss: 0.42 },
  ganache:      { n: ['Ganache', 'Ganache', 'Ganache'], era: 4, color: '#2e140b', use: ['fill', 'coat', 'pipe', 'glaze'], set: 28, gloss: 0.85 },
  brigadeiro:   { n: ['Brigadeiro', 'Brigadeiro', 'Brigadeiro'], era: 6, color: '#3a190d', use: ['fill', 'pipe'], set: 30, gloss: 0.7 },
  dulce:        { n: ['Doce de leite', 'Dulce de leche', 'Dulce de leche'], era: 4, color: '#b86a24', use: ['fill', 'pipe'], set: 25, gloss: 0.85 },
  creamcheese:  { n: ['Creme de cream cheese', 'Crema de queso', 'Cream cheese frosting'], era: 6, color: '#fffbf1', use: ['fill', 'coat', 'pipe'], set: 12, gloss: 0.35 },
  mousse:       { n: ['Mousse', 'Mousse', 'Mousse'], era: 4, color: '#a45c37', use: ['fill', 'coat'], set: 8, gloss: 0.3 },
  caramel:      { n: ['Caramelo', 'Caramelo', 'Caramel'], era: 3, color: '#b5610f', use: ['fill', 'glaze'], set: 35, gloss: 1 },
  mirror:       { n: ['Glaçagem espelhada', 'Glaseado espejo', 'Mirror glaze'], era: 7, color: '#d43b66', use: ['glaze'], set: 24, gloss: 1 }
};
export const PASTES = {
  marzipan:   { n: ['Marzipã', 'Mazapán', 'Marzipan'], era: 1, color: '#ecd3a0', elastic: 0.35, dryMin: 90, minTh: 0.04, tr: 0.15 },
  pastillage: { n: ['Pastilhagem', 'Pastillaje', 'Pastillage'], era: 2, color: '#fbf9f2', elastic: 0.25, dryMin: 20, minTh: 0.025, tr: 0.1 },
  fondant:    { n: ['Pasta americana', 'Fondant extendido', 'Rolled fondant'], era: 6, color: '#ffffff', elastic: 0.7, dryMin: 60, minTh: 0.03, tr: 0.25 },
  gumpaste:   { n: ['Pasta de flores', 'Pasta de goma', 'Gum paste'], era: 5, color: '#fffdf8', elastic: 0.9, dryMin: 15, minTh: 0.006, tr: 0.6 },
  modelchoc:  { n: ['Chocolate para modelar', 'Chocolate para modelar', 'Modelling chocolate'], era: 6, color: '#4a2413', elastic: 0.5, dryMin: 30, minTh: 0.03, tr: 0.05 }
};
export const EQUIP = {
  claybowl:    { slot: 'bowl', era: 0, n: ['Tigela de barro', 'Cuenco de barro', 'Clay bowl'] },
  copperbowl:  { slot: 'bowl', era: 3, n: ['Tigela de cobre', 'Bol de cobre', 'Copper bowl'] },
  steelbowl:   { slot: 'bowl', era: 5, n: ['Tigela de aço', 'Bol de acero', 'Steel bowl'] },
  balance:     { slot: 'scale', era: 0, n: ['Balança de pratos', 'Balanza de platillos', 'Balance scale'] },
  springscale: { slot: 'scale', era: 4, n: ['Balança de mola', 'Balanza de resorte', 'Spring scale'] },
  digiscale:   { slot: 'scale', era: 7, n: ['Balança digital', 'Balanza digital', 'Digital scale'] },
  spoon:       { slot: 'whisk', era: 0, n: ['Colher de pau', 'Cuchara de madera', 'Wooden spoon'] },
  twigwhisk:   { slot: 'whisk', era: 2, n: ['Batedor de varas', 'Batidor de ramas', 'Twig whisk'] },
  wirewhisk:   { slot: 'whisk', era: 3, n: ['Fouet', 'Batidor de varillas', 'Balloon whisk'] },
  rotarywhisk: { slot: 'whisk', era: 4, n: ['Batedor de manivela', 'Batidor de manivela', 'Rotary beater'] },
  standmixer:  { slot: 'mixer', era: 5, n: ['Batedeira planetária', 'Batidora planetaria', 'Stand mixer'] },
  embers:      { slot: 'hob', era: 0, n: ['Braseiro', 'Brasero', 'Brazier'] },
  ironstove:   { slot: 'hob', era: 4, n: ['Fogão de ferro', 'Cocina de hierro', 'Cast-iron stove'] },
  gashob:      { slot: 'hob', era: 5, n: ['Fogareiro a gás', 'Hornillo de gas', 'Gas hob'] },
  induction:   { slot: 'hob', era: 7, n: ['Cooktop de indução', 'Placa de inducción', 'Induction hob'] },
  clayoven:    { slot: 'oven', era: 0, n: ['Forno de barro', 'Horno de barro', 'Clay oven'], drift: 35 },
  brickoven:   { slot: 'oven', era: 1, n: ['Forno a lenha', 'Horno de leña', 'Wood-fired oven'], drift: 28 },
  rangeoven:   { slot: 'oven', era: 4, n: ['Forno de ferro', 'Horno de hierro', 'Cast-iron range oven'], drift: 18 },
  gasoven:     { slot: 'oven', era: 5, n: ['Forno a gás', 'Horno de gas', 'Gas oven'], drift: 8 },
  electricoven:{ slot: 'oven', era: 6, n: ['Forno elétrico', 'Horno eléctrico', 'Electric oven'], drift: 4 },
  convoven:    { slot: 'oven', era: 7, n: ['Forno de convecção', 'Horno de convección', 'Convection oven'], drift: 1 },
  cellar:      { slot: 'fridge', era: 0, n: ['Nicho fresco', 'Nicho fresco', 'Cool niche'], temp: 14 },
  icebox:      { slot: 'fridge', era: 4, n: ['Caixa de gelo', 'Nevera de hielo', 'Icebox'], temp: 8 },
  fridge:      { slot: 'fridge', era: 5, n: ['Geladeira', 'Refrigerador', 'Refrigerator'], temp: 4 },
  blastchiller:{ slot: 'fridge', era: 7, n: ['Ultracongelador', 'Abatidor', 'Blast chiller'], temp: -18 },
  microwave:   { slot: 'micro', era: 7, n: ['Micro-ondas', 'Microondas', 'Microwave'] },
  thermometer: { slot: 'thermo', era: 4, n: ['Termômetro de açúcar', 'Termómetro de azúcar', 'Sugar thermometer'] },
  woodstand:   { slot: 'turntable', era: 0, n: ['Tábua giratória', 'Tabla giratoria', 'Wooden turntable'] },
  ironstand:   { slot: 'turntable', era: 4, n: ['Prato giratório de ferro', 'Plato giratorio de hierro', 'Iron turntable'] },
  steelstand:  { slot: 'turntable', era: 6, n: ['Prato giratório de alumínio', 'Plato giratorio de aluminio', 'Aluminium turntable'] },
  knife:       { slot: 'cutter', era: 0, n: ['Faca', 'Cuchillo', 'Knife'] },
  serrated:    { slot: 'cutter', era: 4, n: ['Faca serrilhada', 'Cuchillo de sierra', 'Serrated knife'] },
  leveler:     { slot: 'cutter', era: 6, n: ['Nivelador de arame', 'Lira niveladora', 'Wire cake leveller'] },
  spatula:     { slot: 'spatula', era: 0, n: ['Espátula', 'Espátula', 'Palette knife'] },
  scraper:     { slot: 'scraper', era: 5, n: ['Raspador de aço', 'Rasqueta de acero', 'Steel scraper'] },
  pipingbag:   { slot: 'bag', era: 4, n: ['Saco de confeitar', 'Manga pastelera', 'Piping bag'] },
  paintbrush:  { slot: 'paint', era: 1, n: ['Pincel', 'Pincel', 'Brush'] },
  airbrush:    { slot: 'paint', era: 7, n: ['Aerógrafo', 'Aerógrafo', 'Airbrush'] }
};
export const PANS = {
  clayround: { shape: 'round', r: 0.9, h: 0.6, era: 0, n: ['Fôrma de barro', 'Molde de barro', 'Clay mould'] },
  hoop:      { shape: 'round', r: 1.0, h: 0.8, era: 2, n: ['Aro de madeira ou metal', 'Aro de madera o metal', 'Cake hoop'] },
  round15:   { shape: 'round', r: 0.75, h: 0.8, era: 4, n: ['Fôrma redonda 15 cm', 'Molde redondo 15 cm', 'Round tin 15 cm'] },
  round20:   { shape: 'round', r: 1.0, h: 0.8, era: 4, n: ['Fôrma redonda 20 cm', 'Molde redondo 20 cm', 'Round tin 20 cm'] },
  round25:   { shape: 'round', r: 1.25, h: 0.8, era: 5, n: ['Fôrma redonda 25 cm', 'Molde redondo 25 cm', 'Round tin 25 cm'] },
  round30:   { shape: 'round', r: 1.5, h: 0.8, era: 6, n: ['Fôrma redonda 30 cm', 'Molde redondo 30 cm', 'Round tin 30 cm'] },
  square20:  { shape: 'square', r: 1.0, h: 0.8, era: 5, n: ['Fôrma quadrada 20 cm', 'Molde cuadrado 20 cm', 'Square tin 20 cm'] },
  heart20:   { shape: 'heart', r: 1.0, h: 0.8, era: 5, n: ['Fôrma coração', 'Molde corazón', 'Heart tin'] },
  tube:      { shape: 'ring', r: 1.0, h: 1.0, era: 4, n: ['Fôrma com furo', 'Molde de corona', 'Tube tin'] },
  silicone:  { shape: 'dome', r: 0.9, h: 0.6, era: 7, n: ['Molde de silicone', 'Molde de silicona', 'Silicone mould'] }
};
export const NOZZLES = {
  round:   { era: 4, n: ['Bico perlê', 'Boquilla redonda', 'Round tip'] }, star: { era: 4, n: ['Bico pitanga', 'Boquilla de estrella', 'Star tip'] },
  closedstar: { era: 5, n: ['Bico estrela fechada', 'Estrella cerrada', 'Closed star tip'] }, petal: { era: 4, n: ['Bico pétala', 'Boquilla de pétalo', 'Petal tip'] },
  leaf:    { era: 4, n: ['Bico folha', 'Boquilla de hoja', 'Leaf tip'] }, basket: { era: 5, n: ['Bico serra', 'Boquilla de cesta', 'Basketweave tip'] },
  russian: { era: 7, n: ['Bico russo', 'Boquilla rusa', 'Russian tip'] }, grass: { era: 6, n: ['Bico chuveirinho', 'Boquilla de césped', 'Grass tip'] }
};
export const ADORNS = {
  rose: { n: ['Rosa', 'Rosa', 'Rose'], era: 1 }, peony: { n: ['Peônia', 'Peonía', 'Peony'], era: 5 }, orchid: { n: ['Orquídea', 'Orquídea', 'Orchid'], era: 5 },
  lily: { n: ['Lírio', 'Lirio', 'Lily'], era: 3 }, daisy: { n: ['Margarida', 'Margarita', 'Daisy'], era: 2 }, blossom: { n: ['Florzinha', 'Florecita', 'Blossom'], era: 1 },
  hydrangea: { n: ['Hortênsia', 'Hortensia', 'Hydrangea'], era: 5 }, sunflower: { n: ['Girassol', 'Girasol', 'Sunflower'], era: 3 }, tulip: { n: ['Tulipa', 'Tulipán', 'Tulip'], era: 3 },
  leaf: { n: ['Folha', 'Hoja', 'Leaf'], era: 0 }, bow: { n: ['Laço', 'Lazo', 'Bow'], era: 3 }, ribbon: { n: ['Fita', 'Cinta', 'Ribbon'], era: 3 },
  pearl: { n: ['Pérolas', 'Perlas', 'Pearls'], era: 2 }, fruit: { n: ['Fruta de marzipã', 'Fruta de mazapán', 'Marzipan fruit'], era: 1 }, butterfly: { n: ['Borboleta', 'Mariposa', 'Butterfly'], era: 3 },
  figure: { n: ['Figura modelada', 'Figura modelada', 'Modelled figure'], era: 2 }, plaque: { n: ['Plaquinha', 'Plaquita', 'Plaque'], era: 2 }, letters: { n: ['Letras e números', 'Letras y números', 'Letters and numbers'], era: 4 },
  lace: { n: ['Renda', 'Encaje', 'Lace'], era: 4 }, custom: { n: ['Peça livre', 'Pieza libre', 'Free piece'], era: 0 },
  candle: { n: ['Vela', 'Vela', 'Candle'], era: 3 }
};
export const SPRINKLES = {
  nonpareils: { era: 3, color: 'mix', n: ['Miçangas', 'Grageas', 'Nonpareils'] }, jimmies: { era: 5, color: '#4a2212', n: ['Granulado', 'Fideos', 'Jimmies'] },
  pearls: { era: 5, color: '#f4efe6', n: ['Pérolas de açúcar', 'Perlas de azúcar', 'Sugar pearls'] }, goldleaf: { era: 1, color: '#e7b84a', n: ['Folha de ouro', 'Pan de oro', 'Gold leaf'] },
  nuts: { era: 0, color: '#b98750', n: ['Castanhas picadas', 'Frutos secos picados', 'Chopped nuts'] }, coconut: { era: 3, color: '#ffffff', n: ['Coco', 'Coco', 'Coconut'] },
  sugardust: { era: 1, color: '#ffffff', n: ['Açúcar polvilhado', 'Azúcar espolvoreado', 'Dusted sugar'] }, cocoadust: { era: 4, color: '#4b2615', n: ['Cacau polvilhado', 'Cacao espolvoreado', 'Dusted cocoa'] },
  berries: { era: 1, color: '#c21832', n: ['Frutas frescas', 'Frutas frescas', 'Fresh berries'] }
};
// Técnicas: id de 'tech' (evento com nota 0..1), usado em combos, desafios e conquistas
const T = (st, pt, es, en) => ({ station: st, n: [pt, es, en] });
export const TECHS = {
  weigh: T('left', 'Pesar', 'Pesar', 'Weighing'), sift: T('left', 'Peneirar', 'Tamizar', 'Sifting'), crack: T('left', 'Quebrar ovos', 'Cascar huevos', 'Cracking eggs'),
  whip: T('left', 'Aerar', 'Montar', 'Whipping'), fold: T('left', 'Incorporar', 'Incorporar con suavidad', 'Folding'), mix: T('left', 'Misturar', 'Mezclar', 'Mixing'),
  fillpan: T('left', 'Encher a fôrma', 'Llenar el molde', 'Filling the tin'), bake: T('left', 'Assar', 'Hornear', 'Baking'), cool: T('left', 'Esfriar', 'Enfriar', 'Cooling'),
  melt: T('left', 'Derreter', 'Derretir', 'Melting'), temper: T('left', 'Temperar chocolate', 'Atemperar chocolate', 'Tempering'), caramel: T('left', 'Caramelizar', 'Caramelizar', 'Caramelising'), emulsify: T('left', 'Emulsionar', 'Emulsionar', 'Emulsifying'),
  level: T('center', 'Nivelar', 'Nivelar', 'Levelling'), stack: T('center', 'Empilhar', 'Apilar', 'Stacking'), soak: T('center', 'Umedecer', 'Almibarar', 'Soaking'), fill: T('center', 'Rechear', 'Rellenar', 'Filling'),
  crumbcoat: T('center', 'Selar migalhas', 'Sellar migas', 'Crumb coating'), coat: T('center', 'Cobrir', 'Cubrir', 'Coating'), smooth: T('center', 'Alisar', 'Alisar', 'Smoothing'), glaze: T('center', 'Glaçar', 'Glasear', 'Glazing'), drip: T('center', 'Efeito drip', 'Efecto goteo', 'Drip effect'),
  pipe: T('center', 'Confeitar com bico', 'Decorar con manga', 'Piping'), place: T('center', 'Posicionar', 'Colocar', 'Placing'), chill: T('center', 'Gelar', 'Refrigerar', 'Chilling'),
  knead: T('right', 'Sovar', 'Amasar', 'Kneading'), roll: T('right', 'Abrir', 'Estirar', 'Rolling'), cut: T('right', 'Cortar', 'Cortar', 'Cutting'), texture: T('right', 'Texturizar', 'Texturizar', 'Texturing'),
  frill: T('right', 'Frisar', 'Rizar', 'Frilling'), cup: T('right', 'Curvar', 'Curvar', 'Cupping'), assemble: T('right', 'Montar', 'Montar', 'Assembling'), paint: T('right', 'Pintar', 'Pintar', 'Painting'), dry: T('right', 'Secar', 'Secar', 'Drying')
};
// Coisas que só vêm por conquista ou desafio (has() exige unlock mesmo no CRIADOR)
export const PRIZES = { time_skip: { prize: true, n: ['Ampulheta do tempo', 'Reloj de arena', 'Hourglass of time'] } };
export const CATALOG = { ingredient: INGREDIENTS, batter: BATTERS, cream: CREAMS, paste: PASTES, equip: EQUIP, pan: PANS, nozzle: NOZZLES, adorn: ADORNS, sprinkle: SPRINKLES, prize: PRIZES };
// Chave de desbloqueio: 'tipo.id' (ex.: 'ingredient.sugar', 'equip.gasoven'); prêmios usam o id puro ('time_skip').
export const UNLOCKABLE = { ...PRIZES };
for (const k in CATALOG) if (k !== 'prize') for (const id in CATALOG[k]) UNLOCKABLE[`${k}.${id}`] = CATALOG[k][id];
export const describe = key => UNLOCKABLE[key] || null;
