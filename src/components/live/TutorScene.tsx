import { useMemo } from "react";

type Sky = { top: string; bottom: string; city: string; lit: number; stars: boolean; sun: string | null };

/** El cielo de la ventana sigue la hora real de la persona. */
function skyFor(hour: number): Sky {
  if (hour >= 6 && hour < 11) return { top: "#9cc9f0", bottom: "#ffd9b8", city: "#7f93b8", lit: 0, stars: false, sun: "#fff3c4" };
  if (hour >= 11 && hour < 17) return { top: "#5fa8ec", bottom: "#bfe1ff", city: "#6f86b0", lit: 0, stars: false, sun: "#fffbe6" };
  if (hour >= 17 && hour < 20) return { top: "#5a4b9a", bottom: "#ff9e6b", city: "#4b4470", lit: 0.5, stars: false, sun: "#ffcf87" };
  return { top: "#0f1733", bottom: "#2c3566", city: "#1b2246", lit: 1, stars: true, sun: null };
}

/** Ventanas encendidas de los edificios: posiciones fijas, parecen al azar. */
const WINDOWS = Array.from({ length: 34 }, (_, i) => ({
  x: 132 + ((i * 37) % 136),
  y: 120 + ((i * 53) % 70),
  on: (i * 7) % 3 !== 0,
}));

/**
 * El "estudio" del coach, detrás del avatar: pared cálida, ventana a la ciudad
 * (el cielo cambia con la hora), biblioteca, lámpara y una planta. Todo en SVG,
 * con un leve movimiento (luces y estrellas) que se apaga con menos movimiento.
 */
export default function TutorScene() {
  const sky = useMemo(() => skyFor(new Date().getHours()), []);

  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="sc-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b3550" />
          <stop offset="1" stopColor="#2a2638" />
        </linearGradient>
        <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky.top} />
          <stop offset="1" stopColor={sky.bottom} />
        </linearGradient>
        <radialGradient id="sc-lamp" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffc978" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffc978" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sc-vignette" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </radialGradient>
      </defs>

      {/* Pared */}
      <rect width="400" height="300" fill="url(#sc-wall)" />

      {/* Ventana con la ciudad */}
      <g>
        <rect x="120" y="40" width="160" height="170" rx="10" fill="url(#sc-sky)" />
        {sky.sun && <circle cx="236" cy="86" r="16" fill={sky.sun} opacity="0.9" />}
        {sky.stars &&
          [
            [140, 60],
            [170, 52],
            [205, 70],
            [250, 56],
            [262, 92],
            [150, 96],
            [228, 104],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 2 ? 1.2 : 1.7} fill="#fff" className="scene-twinkle" style={{ animationDelay: `${i * 0.6}s` }} />
          ))}
        {/* Edificios con una torre con reloj */}
        <g fill={sky.city}>
          <rect x="122" y="150" width="26" height="60" />
          <rect x="150" y="128" width="22" height="82" />
          <rect x="174" y="160" width="20" height="50" />
          <rect x="196" y="112" width="16" height="98" />
          <path d="M196 112 L 204 92 L 212 112 Z" />
          <rect x="214" y="140" width="30" height="70" />
          <rect x="246" y="122" width="20" height="88" />
          <rect x="268" y="156" width="10" height="54" />
        </g>
        <circle cx="204" cy="122" r="4.5" fill={sky.lit ? "#ffe6a8" : "#e9eef7"} opacity="0.9" />
        {sky.lit > 0 &&
          WINDOWS.filter((w) => w.on && w.x < 276 && w.y < 206).map((w, i) => (
            <rect key={i} x={w.x} y={w.y} width="3" height="4" fill="#ffd98a" opacity={sky.lit * 0.85} className={i % 5 === 0 ? "scene-twinkle" : ""} />
          ))}
        {/* Marco y cruz de la ventana */}
        <rect x="120" y="40" width="160" height="170" rx="10" fill="none" stroke="#f1e6d6" strokeWidth="7" />
        <path d="M200 40 V 210 M120 125 H 280" stroke="#f1e6d6" strokeWidth="5" />
        <rect x="110" y="208" width="180" height="9" rx="3" fill="#e8dccb" />
      </g>

      {/* Biblioteca a la izquierda */}
      <g>
        <rect x="6" y="70" width="86" height="230" fill="#4a3b33" />
        {[118, 176, 234].map((y) => (
          <rect key={y} x="6" y={y} width="86" height="6" fill="#5e4a3f" />
        ))}
        {[
          { x: 12, y: 80, h: 38, c: "#e2683f" },
          { x: 22, y: 86, h: 32, c: "#f2c14e" },
          { x: 31, y: 78, h: 40, c: "#3e8e7e" },
          { x: 42, y: 84, h: 34, c: "#7d6bd1" },
          { x: 54, y: 90, h: 28, c: "#e9e1d3" },
          { x: 64, y: 82, h: 36, c: "#d24b5a" },
          { x: 12, y: 140, h: 36, c: "#3e8e7e" },
          { x: 23, y: 146, h: 30, c: "#e9e1d3" },
          { x: 33, y: 138, h: 38, c: "#f2c14e" },
          { x: 46, y: 150, h: 26, c: "#e2683f" },
          { x: 70, y: 144, h: 32, c: "#5fa8ec" },
          { x: 14, y: 198, h: 36, c: "#d24b5a" },
          { x: 26, y: 204, h: 30, c: "#7d6bd1" },
          { x: 38, y: 196, h: 38, c: "#e9e1d3" },
          { x: 52, y: 202, h: 32, c: "#3e8e7e" },
        ].map((b, i) => (
          <rect key={i} x={b.x} y={b.y} width={i % 3 === 0 ? 9 : 8} height={b.h} rx="1.5" fill={b.c} opacity="0.9" />
        ))}
        {/* Globo terráqueo */}
        <circle cx="74" cy="160" r="11" fill="#5fa8ec" opacity="0.9" />
        <path d="M66 156 C 72 152, 76 160, 82 158 M68 166 C 72 162, 78 166, 80 164" stroke="#3e8e7e" strokeWidth="3" fill="none" />
      </g>

      {/* Lámpara de pie a la derecha, con su luz */}
      <circle cx="338" cy="118" r="90" fill="url(#sc-lamp)" className="scene-glow" />
      <g>
        <path d="M322 96 L 354 96 L 346 70 L 330 70 Z" fill="#f2c14e" />
        <rect x="336" y="96" width="4" height="204" fill="#2d2a35" />
      </g>

      {/* Planta colgante */}
      <g className="scene-sway" style={{ transformBox: "fill-box", transformOrigin: "top center" }}>
        <path d="M380 0 V 34" stroke="#6b5a4a" strokeWidth="2" />
        <path d="M368 34 H 392 L 388 50 H 372 Z" fill="#e2683f" />
        {[
          "M372 48 C 362 62, 360 80, 364 96",
          "M380 50 C 378 70, 382 88, 378 108",
          "M388 48 C 396 64, 398 78, 394 92",
        ].map((d, i) => (
          <path key={i} d={d} stroke="#3e8e7e" strokeWidth="3" fill="none" strokeLinecap="round" />
        ))}
        {[
          [364, 62],
          [362, 82],
          [380, 72],
          [380, 96],
          [394, 66],
          [396, 84],
        ].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx="6" ry="3.5" fill="#4fae8f" transform={`rotate(${i % 2 ? 35 : -35} ${x} ${y})`} />
        ))}
      </g>

      {/* Viñeta para que el coach resalte */}
      <rect width="400" height="300" fill="url(#sc-vignette)" />
    </svg>
  );
}
