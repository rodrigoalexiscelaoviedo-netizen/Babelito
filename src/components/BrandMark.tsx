/**
 * Marca de Babelito: una torre de tres ladrillos escalonados (Babel). Cada
 * cosa que aprendés es un ladrillo más. Mismo dibujo que el favicon.
 */
export default function BrandMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={`brand-mark shrink-0 ${className}`} aria-hidden>
      <rect width="64" height="64" rx="16" fill="rgb(var(--coral))" />
      <rect className="brand-brick brand-brick-1" x="10" y="40" width="44" height="13" rx="3.5" fill="#FFC23D" />
      <rect className="brand-brick brand-brick-2" x="17" y="26" width="30" height="13" rx="3.5" fill="#F3F4FA" />
      <rect className="brand-brick brand-brick-3" x="24" y="12" width="16" height="13" rx="3.5" fill="#3DDBA8" />
    </svg>
  );
}
