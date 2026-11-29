import type { CSSProperties } from "react";
import type { TutorMode } from "./TutorStage";

const box: CSSProperties = { transformBox: "fill-box", transformOrigin: "center" };

/** Paleta fija del personaje: no cambia con el tema de la app (la piel no es un color de interfaz). */
const C = {
  skin: "#e9b48f",
  skinLight: "#f3c7a6",
  skinShade: "#cf9873",
  hair: "#3a2620",
  hairLight: "#5c3b2c",
  iris: "#6b4a34",
  mouth: "#7a2e2a",
  tongue: "#e8746a",
  cardigan: "#e2683f",
  cardiganDark: "#b8492a",
  tee: "#f6f1e7",
  gear: "#24252d",
  gearLight: "#3a3c47",
  glass: "#2a2b33",
};

/**
 * El coach de cara y hombros, en SVG (sin imágenes ni servicios).
 * Lee el volumen real de su voz de la variable CSS `--voice` (la pone TutorStage):
 * abre la boca, levanta las cejas y la cabeza acompaña. Lleva auriculares con
 * micrófono: se lee como "alguien en una llamada", no como un dibujo quieto.
 */
export default function TutorAvatar({ mode }: { mode: TutorMode }) {
  const speaking = mode === "speaking";
  const thinking = mode === "thinking";
  const listening = mode === "listening";

  const gaze = thinking ? "translate(3px, -3px)" : listening ? "translate(-1px, 1px)" : "translate(0, 0)";
  const brow = thinking ? "translateY(-4px)" : speaking ? "translateY(calc(var(--voice) * -5px))" : listening ? "translateY(-1.5px)" : "none";
  const head = speaking
    ? "rotate(calc(var(--voice) * 4deg)) translateY(calc(var(--voice) * -3px))"
    : listening
    ? "rotate(-3deg)"
    : thinking
    ? "rotate(2.5deg)"
    : "none";

  return (
    <svg
      viewBox="0 0 240 250"
      aria-hidden
      className={`h-full w-auto drop-shadow-[0_18px_30px_rgba(0,0,0,0.25)] transition-opacity duration-500 ${mode === "connecting" ? "opacity-60" : "opacity-100"}`}
      data-testid="tutor-avatar"
    >
      <defs>
        <linearGradient id="av-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.skinLight} />
          <stop offset="1" stopColor={C.skin} />
        </linearGradient>
        <linearGradient id="av-hair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={C.hairLight} />
          <stop offset="1" stopColor={C.hair} />
        </linearGradient>
        <linearGradient id="av-cardigan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.cardigan} />
          <stop offset="1" stopColor={C.cardiganDark} />
        </linearGradient>
        <radialGradient id="av-blush">
          <stop offset="0" stopColor="#f08a7a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#f08a7a" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g className="motion-safe:animate-avatar-breathe">
        {/* Hombros: cardigan sobre remera */}
        <path d="M8 250 C 12 204, 50 184, 92 178 L 148 178 C 190 184, 228 204, 232 250 Z" fill="url(#av-cardigan)" />
        <path d="M96 178 L 120 216 L 144 178 Z" fill={C.tee} />
        <path d="M96 178 L 112 230 M144 178 L 128 230" stroke={C.cardiganDark} strokeWidth="4" strokeLinecap="round" />
        <circle cx="113" cy="236" r="2.6" fill={C.cardiganDark} />
        <circle cx="127" cy="236" r="2.6" fill={C.cardiganDark} />

        {/* Cuello */}
        <path d="M104 148 L 104 182 C 111 192, 129 192, 136 182 L 136 148 Z" fill={C.skinShade} />
        <path d="M104 156 C 112 170, 128 170, 136 156 L 136 166 C 128 176, 112 176, 104 166 Z" fill={C.hair} opacity="0.16" />

        {/* Cabeza: gira y acompaña la voz desde el cuello */}
        <g style={{ transformBox: "view-box", transformOrigin: "120px 168px", transform: head, transition: "transform 0.35s ease-out" }}>
          {/* Pelo de atrás: rulos con volumen */}
          <g fill="url(#av-hair)">
            <circle cx="80" cy="86" r="26" />
            <circle cx="98" cy="60" r="27" />
            <circle cx="126" cy="52" r="29" />
            <circle cx="154" cy="64" r="26" />
            <circle cx="168" cy="92" r="22" />
            <circle cx="70" cy="114" r="17" />
            <circle cx="172" cy="118" r="15" />
          </g>

          {/* Orejas */}
          <ellipse cx="72" cy="116" rx="8" ry="12" fill={C.skinShade} />
          <ellipse cx="168" cy="116" rx="8" ry="12" fill={C.skinShade} />

          {/* Cara */}
          <path d="M74 104 C 74 66, 96 56, 120 56 C 144 56, 166 66, 166 104 C 166 140, 146 164, 120 164 C 94 164, 74 140, 74 104 Z" fill="url(#av-skin)" />
          {/* Sombra suave bajo el pelo */}
          <path d="M76 96 C 90 80, 150 80, 164 96 C 150 88, 90 88, 76 96 Z" fill={C.hair} opacity="0.12" />

          {/* Rulos de adelante */}
          <g fill="url(#av-hair)">
            <circle cx="88" cy="74" r="14" />
            <circle cx="108" cy="64" r="15" />
            <circle cx="132" cy="63" r="15" />
            <circle cx="152" cy="74" r="13" />
            <circle cx="78" cy="90" r="10" />
            <circle cx="162" cy="90" r="9" />
          </g>
          <path d="M100 58 C 106 54, 114 54, 118 58" stroke="#7a5240" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.7" />
          <path d="M126 58 C 132 54, 140 55, 144 60" stroke="#7a5240" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity="0.7" />

          {/* Cejas */}
          <g style={{ ...box, transform: brow, transition: "transform 0.25s ease-out" }}>
            <path d="M89 95 C 95 89, 105 89, 111 93" fill="none" stroke={C.hair} strokeWidth="4.5" strokeLinecap="round" />
            <path d="M129 93 C 135 89, 145 89, 151 95" fill="none" stroke={C.hair} strokeWidth="4.5" strokeLinecap="round" />
          </g>

          {/* Ojos: parpadean */}
          <g className="motion-safe:animate-avatar-blink" style={box}>
            <ellipse cx="100" cy="111" rx="7.5" ry="8" fill="#fff" />
            <ellipse cx="140" cy="111" rx="7.5" ry="8" fill="#fff" />
            <g style={{ transform: gaze, transition: "transform 0.4s ease-out" }}>
              <circle cx="100.5" cy="112" r="5" fill={C.iris} />
              <circle cx="140.5" cy="112" r="5" fill={C.iris} />
              <circle cx="100.5" cy="112" r="2.4" fill="#1b1310" />
              <circle cx="140.5" cy="112" r="2.4" fill="#1b1310" />
              <circle cx="102.4" cy="109.8" r="1.7" fill="#fff" />
              <circle cx="142.4" cy="109.8" r="1.7" fill="#fff" />
            </g>
            <path d="M92 106 C 96 101, 105 101, 109 106" fill="none" stroke={C.hair} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M131 106 C 135 101, 144 101, 148 106" fill="none" stroke={C.hair} strokeWidth="2.6" strokeLinecap="round" />
          </g>

          {/* Anteojos redondos */}
          <g fill="none" stroke={C.glass} strokeWidth="2.6">
            <circle cx="100" cy="112" r="14" />
            <circle cx="140" cy="112" r="14" />
            <path d="M114 111 C 117 108, 123 108, 126 111" />
            <path d="M86 110 L 76 106 M154 110 L 164 106" />
          </g>
          <path d="M91 104 L 96 100" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
          <path d="M131 104 L 136 100" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.5" />

          {/* Nariz y mejillas */}
          <path d="M120 116 C 117 126, 116 129, 123 130" fill="none" stroke={C.skinShade} strokeWidth="3" strokeLinecap="round" />
          <circle cx="90" cy="132" r="11" fill="url(#av-blush)" />
          <circle cx="150" cy="132" r="11" fill="url(#av-blush)" />

          {/* Boca: sonrisa que se abre con la voz */}
          <path
            d="M106 142 C 113 150, 127 150, 134 142"
            fill="none"
            stroke={C.mouth}
            strokeWidth="3.5"
            strokeLinecap="round"
            style={{ opacity: speaking ? "calc(1 - var(--voice) * 4)" : 1 }}
          />
          <g style={{ ...box, transformOrigin: "center top", transform: "scaleY(calc(0.3 + var(--voice) * 1.2))", opacity: speaking ? "calc(var(--voice) * 4)" : 0 }}>
            <path d="M105 141 C 112 140, 128 140, 135 141 C 133 157, 107 157, 105 141 Z" fill={C.mouth} />
            <path d="M108 142 C 114 141.5, 126 141.5, 132 142 L 131 145 C 125 144.5, 115 144.5, 109 145 Z" fill="#fff" />
            <path d="M112 151 C 116 147, 124 147, 128 151 C 124 154, 116 154, 112 151 Z" fill={C.tongue} />
          </g>

          {/* Auriculares con micrófono */}
          <path d="M64 114 C 58 34, 182 34, 176 114" fill="none" stroke={C.gear} strokeWidth="7" strokeLinecap="round" />
          <path d="M70 60 C 92 36, 148 36, 170 60" fill="none" stroke={C.gearLight} strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
          <rect x="56" y="100" width="18" height="32" rx="8" fill={C.gear} />
          <rect x="166" y="100" width="18" height="32" rx="8" fill={C.gear} />
          <rect x="60" y="106" width="5" height="20" rx="2.5" fill={C.cardigan} />
          <rect x="175" y="106" width="5" height="20" rx="2.5" fill={C.cardigan} />
          <path d="M66 128 C 68 150, 84 158, 98 155" fill="none" stroke={C.gear} strokeWidth="3.2" strokeLinecap="round" />
          <rect x="95" y="150" width="11" height="8" rx="4" fill={C.gear} />
          {/* Luz del micrófono: se enciende mientras habla */}
          <circle cx="104" cy="154" r="1.8" fill={C.cardigan} style={{ opacity: speaking ? "calc(0.4 + var(--voice) * 3)" : 0.25 }} />
        </g>
      </g>
    </svg>
  );
}
