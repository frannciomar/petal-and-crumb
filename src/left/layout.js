// Onde fica cada coisa. Duas arrumações: em pé (três fileiras, cabe em |x| ~ 3) e deitada (duas fileiras, a área inteira, |x| <= 4,3).
// As posições são trocadas no próprio vetor: quem guardou a referência enxerga a nova arrumação.
// Lógica: à esquerda o calor (fogareiro, tigelinha), no meio pesar e misturar (balança, utensílios, peneira, batedeira), à direita a fôrma; na frente os cremes prontos e as sobras.
const TALL = {
  scale: [-0.97, 0.34, 0.72], hob: [-2.3, 0.5, -1.12], mixer: [1.72, 0.24, -0.72], side: [-2.43, 0, 1.2], micro: [1.0, 4.27, -2.4],
  crock: [-0.84, 0, -1.0], sieve: [0.24, 0.02, -1.05], pail: [0.14, 0, 3.08], tower: [-1.98, 4.0, -2.36],
  tray: [-1.54, 0, 2.77], trayStep: [0.86, 0, 0], shelf: [3.36, 6, 0], rows: [2.27, 1.28, 0.2]                // meia largura da estante, colunas à vista, centro; altura das duas prateleiras e quanto a etiqueta de baixo sobe
};
// Deitada, a estante termina antes da batedeira: nenhum rótulo fica escondido.
const WIDE = {
  scale: [-1.6, 0.34, 0.85], hob: [-3.25, 0.5, -1.0], mixer: [2.75, 0.24, -1.1], side: [-3.55, 0, 1.0], micro: [1.45, 4.27, -2.4],
  crock: [-1.75, 0, -0.85], sieve: [-0.05, 0.02, -1.0], pail: [3.96, 0, 1.75], tower: [-2.1, 4.0, -2.36],
  tray: [3.1, 0, 1.06], trayStep: [0, 0, 0.84], shelf: [3.2, 6, -1.0], rows: [2.12, 1.02, 0]
};
export const POS = structuredClone(TALL);
export const isWide = aspect => aspect > 1.2;
let now = false;
export const layout = { get wide() { return now; }, apply(w) { now = w; const s = w ? WIDE : TALL; for (const k in s) for (let i = 0; i < s[k].length; i++) POS[k][i] = s[k][i]; } };
// a fôrma muda de tamanho: fica sempre inteira na tela e longe da batedeira
export const panSpot = r => now ? [r > 1.4 ? 1 : 1.08, 0.1, r > 1.4 ? 1.1 : 0.87] : [r > 1.4 ? 1.64 : r > 1.1 ? 1.7 : 1.8, 0.1, r > 1.4 ? 1.9 : r > 1.1 ? 1.68 : 1.5];
export const traySlot = n => [POS.tray[0] + (n - 1) * POS.trayStep[0], 0.1, POS.tray[2] + (n - 1) * POS.trayStep[2]];
