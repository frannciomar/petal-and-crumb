// Unidade do mundo: 1 = 10 cm. Tampo das bancadas em y = 0; chão em y = -9.
// Cada estação tem um sistema LOCAL: +x direita do jogador, +y cima, +z em direção ao jogador, origem no centro do tampo.
export const BUILD = 'BETA 2.0';
export const AUTHOR = 'Franciomar Silva';
export const QUALITY = ['low', 'medium', 'high'];
export const ORDER = ['left', 'center', 'right'];
// Uma única bancada comprida: as três áreas lado a lado, todas de frente; a câmera só desliza de lado.
export const SPAN = 8.6;
export const STATIONS = {
  left:   { pos: [-SPAN, 0, 0], yaw: 0 },
  center: { pos: [0, 0, 0],   yaw: 0 },
  right:  { pos: [SPAN, 0, 0],  yaw: 0 }
};
// Vistas: c = ponto olhado (local); pitch em graus (para baixo); w,h = caixa que sempre cabe na tela.
// `wide` (opcional) vale em telas largas, onde sobra lado e falta altura: a câmera chega mais perto e olha mais de cima. Entre as duas, mistura.
// `column` é a ordem de cima para baixo do deslize vertical; as demais só abrem por código (nav.go).
export const VIEWS = {
  left: {
    column: ['micro', 'bench', 'oven'],
    micro: { c: [0, 5.3, -2.2], pitch: 7, w: 6.6, h: 5.5 },
    bench: { c: [0.06, 0.6, 0], pitch: 43.5, w: 6.98, h: 8, wide: { c: [0, 0.75, -0.15], pitch: 43, w: 8.8, h: 6.8 } },
    oven:  { c: [0, -3.3, 3.2], pitch: 14, w: 7.2, h: 6.6, wide: { c: [0, -3.15, 3.2], pitch: 12, w: 8.6, h: 5.9 } },
    close: { c: [0, 0.7, 0.4], pitch: 48, w: 3.8, h: 4.6 }
  },
  center: {
    column: ['shelf', 'bench', 'fridge'],
    shelf:  { c: [0, 5.4, -2.6], pitch: 5, w: 6.8, h: 5.5, wide: { c: [0, 6.2, -2.6], pitch: 3, w: 8.8, h: 7.6 } },
    bench:  { c: [0, 1.0, 0], pitch: 34, w: 6.8, h: 8, wide: { c: [0, 1.05, 0], pitch: 37, w: 8.8, h: 6.8 } },
    fridge: { c: [0, -3.3, 3.2], pitch: 14, w: 7.2, h: 6.6, wide: { c: [0, -3.15, 3.2], pitch: 12, w: 8.6, h: 5.9 } },
    close:  { c: [0, 1.2, 0], pitch: 30, w: 4.0, h: 4.6 },
    top:    { c: [0, 1.0, 0], pitch: 72, w: 4.6, h: 5 },
    show:   { c: [0, 1.5, 0], pitch: 13, w: 5.4, h: 5.2 },
    book:   { c: [0, 2.4, 2.6], pitch: 56, w: 5.0, h: 7.2 },
    decor:  { c: [0, 3.29, 1.27], pitch: 56, w: 5.0, h: 7.2, wide: { c: [0, 2.4, 2.6], pitch: 56, w: 5.0, h: 7.2 } }   // livro mais embaixo, para ver a cozinha mudar de cor
  },
  right: {
    column: ['rack', 'bench', 'drawer'],
    rack:   { c: [0, 5.3, -2.2], pitch: 7, w: 6.6, h: 5.5 },
    bench:  { c: [0, 0.4, 0], pitch: 46, w: 6.8, h: 8, wide: { c: [0, 0.45, 0], pitch: 50, w: 8.8, h: 6.2 } },
    drawer: { c: [0, -2.4, 3.4], pitch: 40, w: 7.0, h: 5.5 },
    close:  { c: [0, 0.3, 0.5], pitch: 55, w: 3.4, h: 4.2 }
  }
};
// Espaço de bancada que cabe na tela em pé
export const BENCH = { x: 3.2, zBack: -2.8, zFront: 3.0, half: 3.2 };
// Pontos reservados, em coordenadas locais da estação. Só o dono do ponto coloca objetos ali.
export const ANCHORS = {
  left: {
    scale: [-2.3, 0, 0.9], bowl: [0, 0, 0.7], mixer: [1.9, 0, -1.3], hob: [-2.1, 0, -1.5], pans: [2.3, 0, 1.3],
    ingredients: [0, 0, -2.2], cooling: [2.2, 0, 2.3], tray: [0, 0, 2.5],
    shelfY: 4.0, micro: [0, 4.0, -2.4],
    oven:   { c: [-1.2, -3.4, 0], w: 4.6, h: 5.4, d: 6.0 },     // vão aberto no armário; frente em z = 3.1
    fridge: { c: [2.35, -3.4, 0], w: 2.3, h: 5.4, d: 6.0 }
  },
  center: {
    turntable: [0, 0, 0.2], tools: [2.5, 0, -1.4], creams: [-2.4, 0, -1.6], nozzles: [2.5, 0, 1.4], incoming: [-2.4, 0, 1.6],
    adorns: [0, 0, 2.6], book: [-2.45, 0, -3.1], swatches: [2.55, 2.2, -3.5], bookOpen: [0, 2.4, 2.6], hourglass: [3.25, 2.88, -3.1], sill: [0, 2.88, -3.08], shelfY: 4.7, plaque: [0, 9.3, -3.45],
    fridge: { c: [0, -3.4, 0], w: 6.8, h: 5.4, d: 6.0 }
  },
  right: {
    board: [0, 0, 0.5], pastes: [-2.4, 0, -1.7], tools: [2.5, 0, -1.2], cutters: [2.4, 0, 1.4], paints: [-2.5, 0, 0.9], pieces: [0, 0, -2.2], outgoing: [0, 0, 2.6],
    shelfY: 4.0, rack: [0, 4.0, -2.4],
    drawer: { c: [0, -1.6, 0.3], w: 6.6, h: 1.8, d: 5.6 }
  }
};
export const ROOM = { floor: -9, ceil: 15, back: -3.6 };
