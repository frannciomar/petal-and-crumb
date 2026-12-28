// Régua única de notas (ficha da vitrine, livro, capítulos). PASS = nota mínima para valer no capítulo.
export const PASS = 50;
export const STARS = [PASS, 70, 88];
export const starsOf = score => STARS.filter(s => score >= s).length;
