// Fórmulas de referência (gramas) e exigências de processo de cada massa, creme e pasta.
// Servem para reconhecer o que está na tigela e para dar nota quando não há receita ativa.
export const PROTO = {
  // massas
  honeycake: { kind: 'layer', ing: { flour: 220, honey: 200, eggs: 100, oil: 50, cinnamon: 4 } },
  fruitcake: { kind: 'layer', ing: { flour: 200, honey: 70, butter: 90, eggs: 100, driedfruit: 250, walnuts: 60, yeast: 50, cinnamon: 4 } },
  biscuit: { kind: 'layer', ing: { eggs: 240, sugar: 120, flour: 120 } },
  genoise: { kind: 'layer', ing: { eggs: 200, sugar: 120, cakeflour: 120, butter: 40 } },
  pound: { kind: 'layer', ing: { flour: 225, butter: 225, sugar: 225, eggs: 225 } },
  victoria: { kind: 'layer', ing: { flour: 200, butter: 200, sugar: 200, eggs: 200, baking: 9, milk: 30 } },
  chocolate: { kind: 'layer', ing: { flour: 180, cocoa: 55, sugar: 230, eggs: 100, milk: 180, oil: 90, baking: 7, soda: 2 } },
  angel: { kind: 'layer', ing: { eggwhites: 330, sugar: 240, cakeflour: 110, tartar: 4, vanilla: 4 } },
  carrot: { kind: 'layer', ing: { flour: 220, carrot: 260, sugar: 210, oil: 160, eggs: 150, baking: 9, cinnamon: 3 } },
  chiffon: { kind: 'layer', ing: { cakeflour: 170, sugar: 190, eggs: 300, oil: 80, milk: 110, baking: 8 } },
  redvelvet: { kind: 'layer', ing: { flour: 230, sugar: 240, buttermilk: 220, oil: 130, eggs: 100, cocoa: 10, soda: 4, colorgel: 8 } },
  joconde: { kind: 'layer', ing: { almondflour: 120, icingsugar: 110, eggs: 170, eggwhites: 110, flour: 32, butter: 25, sugar: 20 } },
  // cremes
  honeyglaze: { kind: 'cream', T: 45, ing: { honey: 200, water: 40, butter: 20 } },
  whipped: { kind: 'cream', air: [0.7, 1.0], cold: 14, ing: { cream: 400, sugar: 40, vanilla: 4 } },
  jam: { kind: 'cream', T: 102, ing: { strawberry: 300, sugar: 200, lemon: 15 } },
  custard: { kind: 'cream', T: 80, over: 93, ing: { milk: 400, yolks: 80, sugar: 90, cornstarch: 35, vanilla: 4 } },
  icing: { kind: 'cream', ing: { icingsugar: 300, water: 45, lemon: 10 } },
  meringue: { kind: 'cream', air: [0.82, 1.04], ing: { eggwhites: 120, sugar: 220, tartar: 1 } },
  royal: { kind: 'cream', air: [0.25, 0.95], ing: { icingsugar: 400, eggwhites: 75, lemon: 5 } },
  buttercream: { kind: 'cream', air: [0.5, 1.05], ing: { butter: 250, icingsugar: 350, milk: 30, vanilla: 5 } },
  swissmeringue: { kind: 'cream', T: 60, over: 78, air: [0.55, 1.05], ing: { eggwhites: 150, sugar: 230, butter: 330, vanilla: 5 } },
  ganache: { kind: 'cream', T: 33, over: 70, melt: 0.95, ing: { darkchoc: 250, cream: 250 } },
  brigadeiro: { kind: 'cream', T: 92, ing: { condensed: 395, cocoa: 25, butter: 20 } },
  dulce: { kind: 'cream', T: 98, ing: { condensed: 400 } },
  creamcheese: { kind: 'cream', air: [0.2, 0.85], ing: { creamcheese: 300, butter: 100, icingsugar: 180, vanilla: 4 } },
  mousse: { kind: 'cream', air: [0.4, 0.95], melt: 0.9, ing: { cream: 350, darkchoc: 170, eggwhites: 60, sugar: 30, gelatin: 4 } },
  caramel: { kind: 'cream', car: [0.3, 0.78], ing: { sugar: 200, water: 50, cream: 110, butter: 60, salt: 2 } },
  mirror: { kind: 'cream', T: 75, melt: 0.95, ing: { sugar: 150, glucose: 150, water: 110, condensed: 100, whitechoc: 150, gelatin: 10, colorgel: 4 } },
  // pastas
  marzipan: { kind: 'paste', ing: { almondflour: 250, icingsugar: 200, eggwhites: 35, rosewater: 5 } },
  pastillage: { kind: 'paste', ing: { icingsugar: 400, cornstarch: 60, water: 40, gelatin: 8, gumtex: 3 } },
  fondant: { kind: 'paste', ing: { icingsugar: 450, glucose: 70, water: 35, gelatin: 8, butter: 10 } },
  gumpaste: { kind: 'paste', ing: { icingsugar: 400, eggwhites: 60, gumtex: 16, butter: 10 } },
  modelchoc: { kind: 'paste', T: 32, over: 60, melt: 0.95, ing: { darkchoc: 250, glucose: 90 } }
};
