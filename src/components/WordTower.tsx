import type { CSSProperties } from "react";

/** Filas de la torre, de la base a la cima: frases cortas que se usan de verdad. */
const ROWS: string[][] = [
  ["I'd love to", "No worries", "See you later"],
  ["Cheers!", "Fancy a coffee?", "Sure"],
  ["Bon dia", "Gràcies"],
  ["Hello"],
];
const TONES = ["bg-coral text-ink-900", "bg-gold-soft text-ongold", "bg-mint text-ink-900", "bg-sky text-ink-900", "bg-ink-700 text-paper"];

/**
 * Torre de Babel hecha de frases: se arma una sola vez al cargar, ladrillo a
 * ladrillo desde la base. Es el momento de la marca en el login.
 */
export default function WordTower() {
  let n = 0;
  return (
    <div className="flex flex-col-reverse items-center gap-2" aria-hidden>
      {ROWS.map((row, r) => (
        <div key={r} className="flex justify-center gap-2">
          {row.map((word) => {
            const i = n++;
            return (
              <span
                key={word}
                className={`word-brick whitespace-nowrap rounded-xl px-4 py-2.5 font-display text-sm font-semibold ${TONES[i % TONES.length]}`}
                style={{ "--d": `${0.25 + i * 0.09}s` } as CSSProperties}
              >
                {word}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}
