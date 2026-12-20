/**
 * Compara lo que la persona escribió con la respuesta esperada, sin que se
 * autoevalúe. Ignora mayúsculas, tildes, puntuación y contracciones comunes.
 */
function words(s: string): string[] {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/** 0..1: proporción de palabras de la respuesta que aparecen en lo escrito (con penalización por sobrantes). */
export function answerSimilarity(guess: string, expected: string): number {
  const g = words(guess);
  const e = words(expected);
  if (g.length === 0 || e.length === 0) return 0;
  const pool = [...g];
  let hit = 0;
  for (const w of e) {
    const i = pool.indexOf(w);
    if (i >= 0) {
      hit++;
      pool.splice(i, 1);
    }
  }
  const recall = hit / e.length;
  const precision = hit / g.length;
  return Math.min(recall, precision * 1.25);
}

/** ¿Cuenta como acierto? Admite un detalle chico (una palabra de más o de menos en frases largas). */
export function answerMatches(guess: string, expected: string, threshold = 0.8): boolean {
  return answerSimilarity(guess, expected) >= threshold;
}
