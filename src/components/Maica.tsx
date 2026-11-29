import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { maicaEmit, useMaicaEvents, type MaicaEvent } from "../lib/maicaBus";
import { haptic } from "./Confetti";

/**
 * Maica, la gata atigrada de Babelito. Un personaje con partes que se mueven
 * por separado (cabeza, orejas, ojos, boca, bigotes, patas y cola), poses y
 * ángulos, vida propia (parpadea, mira, bosteza, se lame la pata) y reacciones
 * (al tocarla, y a lo que pasa en la app vía maicaBus).
 *
 * Todo en SVG + CSS. Con "reducir movimiento" queda quieta y solo cambia la cara.
 */

export type MaicaMood =
  | "happy"
  | "celebrating"
  | "sleeping"
  | "curious"
  | "sad"
  | "thinking"
  | "love"
  | "talking"
  | "surprised";

export type MaicaPose = "sit" | "peek";
export type MaicaFacing = "front" | "left" | "right";

type Reaction = "boop" | "meow" | "cheer" | "celebrate" | "oops" | "love" | "think";
type Idle = "look" | "earL" | "earR" | "yawn" | "groom" | "flick" | "tilt";

const SIZE = { sm: 64, md: 104, lg: 140, xl: 180 } as const;

// ── Paleta: atigrada gris cálido, ojos verde oliva, nariz rosada ─────────────
const FUR = "#a39888";
const FUR_SHADE = "#8b8072";
const STRIPE = "#5a4f45";
const CREAM = "#efe4cf";
const EYE = "#9fae5a";
const PUPIL = "#1f1a17";
const NOSE = "#d98b8b";
const EAR_IN = "#f5b2c2";
const MOUTH = "#7a2f35";
const TONGUE = "#ee8a94";
const BLUSH = "#f39aa8";

interface MaicaProps {
  mood?: MaicaMood;
  size?: keyof typeof SIZE | number;
  pose?: MaicaPose;
  facing?: MaicaFacing;
  /** Se puede tocar (reacciona) y sus ojos siguen el dedo o el mouse. */
  interactive?: boolean;
  /** Reacciona a los eventos de la app (maicaBus). */
  listen?: boolean;
  className?: string;
  /** Para lectores de pantalla; sin label es decorativa. */
  label?: string;
}

function reducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

const REACTION_MS: Record<Reaction, number> = { boop: 1400, meow: 1300, cheer: 1500, celebrate: 2200, oops: 1700, love: 1800, think: 2400 };
const EVENT_TO_REACTION: Record<MaicaEvent, Reaction> = { cheer: "cheer", celebrate: "celebrate", oops: "oops", love: "love", think: "think" };

export default function Maica({
  mood = "happy",
  size = "md",
  pose = "sit",
  facing = "front",
  interactive = false,
  listen = false,
  className = "",
  label,
}: MaicaProps) {
  const px = typeof size === "number" ? size : SIZE[size];
  const ref = useRef<SVGSVGElement>(null);
  const [idle, setIdle] = useState<Idle | null>(null);
  const [reaction, setReaction] = useState<Reaction | null>(null);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const reactTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const taps = useRef(0);

  function react(r: Reaction) {
    if (reactTimer.current) clearTimeout(reactTimer.current);
    setIdle(null);
    setReaction(r);
    reactTimer.current = setTimeout(() => setReaction(null), REACTION_MS[r]);
  }
  useEffect(() => () => {
    if (reactTimer.current) clearTimeout(reactTimer.current);
  }, []);

  useMaicaEvents((s) => react(EVENT_TO_REACTION[s.event]), listen);

  // Vida propia: cada pocos segundos hace algo chiquito.
  useEffect(() => {
    if (mood === "sleeping" || reducedMotion()) return;
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      t = setTimeout(() => {
        const options: Idle[] = ["look", "look", "earL", "earR", "flick", "tilt", "yawn", "groom"];
        const pick = options[Math.floor(Math.random() * options.length)];
        if (pick === "look") setLook({ x: Math.round(Math.random() * 2 - 1), y: Math.random() > 0.7 ? -1 : 0 });
        setIdle(pick);
        setTimeout(() => {
          setIdle(null);
          if (pick === "look" && Math.random() > 0.5) setLook({ x: 0, y: 0 });
        }, pick === "yawn" || pick === "groom" ? 1600 : 1100);
        next();
      }, 2800 + Math.random() * 4200);
    };
    next();
    return () => clearTimeout(t);
  }, [mood]);

  // Sus ojos (y un poco la cabeza) siguen el puntero. Sin re-render: variables CSS.
  useEffect(() => {
    if (!interactive || reducedMotion()) return;
    const svg = ref.current;
    if (!svg) return;
    const onMove = (e: globalThis.PointerEvent) => {
      const r = svg.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
      const dy = (e.clientY - (r.top + r.height * 0.4)) / (window.innerHeight / 2);
      svg.style.setProperty("--mx", Math.max(-1, Math.min(1, dx * 1.6)).toFixed(3));
      svg.style.setProperty("--my", Math.max(-1, Math.min(1, dy * 1.6)).toFixed(3));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [interactive]);

  function onTap(e: PointerEvent<SVGSVGElement>) {
    if (!interactive) return;
    e.stopPropagation();
    taps.current += 1;
    const order: Reaction[] = ["boop", "love", "meow"];
    const r = order[(taps.current - 1) % order.length];
    react(r);
    haptic(r === "meow" ? [10, 40, 10] : 12);
    if (r === "love") maicaEmit("love");
  }

  // ── Expresión final: reacción > gesto de vida propia > ánimo base ──────────
  const state: string = reaction ?? (idle === "yawn" || idle === "groom" ? idle : mood);
  const sleeping = state === "sleeping";
  const eyes: "open" | "happy" | "closed" | "heart" | "wide" | "sad" | "squint" =
    sleeping || state === "yawn"
      ? "closed"
      : state === "boop" || state === "celebrating" || state === "celebrate" || state === "cheer" || state === "groom"
      ? "happy"
      : state === "love"
      ? "heart"
      : state === "surprised" || state === "meow"
      ? "wide"
      : state === "sad" || state === "oops"
      ? "sad"
      : state === "thinking" || state === "think"
      ? "squint"
      : "open";
  const mouth: "smile" | "open" | "yawn" | "flat" | "lick" | "o" =
    state === "yawn"
      ? "yawn"
      : state === "meow" || state === "talking" || state === "celebrate" || state === "celebrating" || state === "cheer"
      ? "open"
      : state === "sad" || state === "oops"
      ? "flat"
      : state === "groom"
      ? "lick"
      : state === "surprised" || state === "thinking" || state === "think" || state === "curious"
      ? "o"
      : "smile";
  const pawsUp = state === "cheer" || state === "celebrate" || state === "celebrating";
  const pawToMouth = state === "groom";
  const earsDown = state === "sad" || state === "oops";
  const headTilt =
    state === "curious" || idle === "tilt" ? -12 : state === "thinking" || state === "think" ? 9 : state === "boop" ? -6 : state === "sad" || state === "oops" ? 4 : 0;
  const fx = facing === "left" ? -11 : facing === "right" ? 11 : 0;
  const lookX = idle === "look" ? look.x * 2.5 : state === "thinking" || state === "think" ? 2.5 : 0;
  const lookY = idle === "look" ? look.y * 2 : state === "thinking" || state === "think" ? -2.5 : 0;
  const bodyAnim =
    state === "celebrate" || state === "celebrating"
      ? "mc-jump"
      : state === "cheer"
      ? "mc-hop"
      : state === "boop"
      ? "mc-squish"
      : state === "oops"
      ? "mc-shrink"
      : sleeping
      ? "mc-breathe-slow"
      : "mc-breathe";
  const tailAnim = sleeping ? "" : pawsUp || state === "love" ? "mc-tail-fast" : idle === "flick" || state === "curious" ? "mc-tail-flick" : earsDown ? "" : "mc-tail";

  const vars = {
    "--fx": `${fx}px`,
    "--lx": `${lookX}px`,
    "--ly": `${lookY}px`,
    "--tilt": `${headTilt + (facing === "left" ? -8 : facing === "right" ? 8 : 0)}deg`,
  } as CSSProperties;

  const peek = pose === "peek";

  return (
    <svg
      ref={ref}
      width={px}
      height={peek ? Math.round((px * 110) / 160) : px}
      viewBox={peek ? "0 10 160 110" : "0 0 160 160"}
      className={`maica overflow-visible ${interactive ? "cursor-pointer select-none [-webkit-tap-highlight-color:transparent]" : ""} ${className}`}
      style={vars}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      onPointerDown={interactive ? onTap : undefined}
      data-state={state}
    >
      {!peek && <ellipse cx="80" cy="152" rx="38" ry="5" fill="#000" opacity="0.12" className={bodyAnim === "mc-jump" ? "mc-shadow-jump" : ""} />}

      <g className={bodyAnim} style={{ transformBox: "view-box", transformOrigin: "80px 150px" }}>
        {/* ── Cola (del lado contrario a donde mira) ───────────────────────── */}
        {!peek && (
          <g style={{ transform: facing === "right" ? "scaleX(-1)" : undefined, transformBox: "view-box", transformOrigin: "80px 0" }}>
            <g className={tailAnim} style={{ transformBox: "view-box", transformOrigin: "108px 142px" }}>
              <path
                d={sleeping ? "M106 144 C 132 148, 150 140, 146 124" : earsDown ? "M106 144 C 128 150, 140 148, 150 150" : "M106 142 C 138 142, 152 112, 136 88"}
                stroke={FUR}
                strokeWidth="13"
                fill="none"
                strokeLinecap="round"
              />
              <path
                d={sleeping ? "M138 142 L 144 138 M146 132 L 140 130" : earsDown ? "M128 149 L 130 143 M140 150 L 141 144" : "M140 120 L 148 118 M143 106 L 136 102"}
                stroke={STRIPE}
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>
          </g>
        )}

        {/* ── Cuerpo sentado ──────────────────────────────────────────────── */}
        {!peek && (
          <g>
            <path d="M46 150 C 38 122, 50 94, 80 92 C 110 94, 122 122, 114 150 Z" fill={FUR} />
            <path d="M48 140 C 52 128, 56 122, 60 120 M112 140 C 108 128, 104 122, 100 120" stroke={STRIPE} strokeWidth="3.5" strokeLinecap="round" opacity="0.7" />
            <path d="M46 132 C 50 124, 54 120, 58 118" stroke={STRIPE} strokeWidth="3" strokeLinecap="round" opacity="0.5" />
            <path d="M63 150 C 58 128, 67 110, 80 108 C 93 110, 102 128, 97 150 Z" fill={CREAM} />
          </g>
        )}

        {/* ── Patas delanteras: apoyadas, levantadas o una a la boca ────────── */}
        {!peek && !pawsUp && !pawToMouth && (
          <g fill={CREAM}>
            <ellipse cx="68" cy="149" rx="10" ry="6.5" />
            <ellipse cx="92" cy="149" rx="10" ry="6.5" />
            <path d="M64 151 L 64 147 M68 152 L 68 147 M72 151 L 72 147 M88 151 L 88 147 M92 152 L 92 147 M96 151 L 96 147" stroke={FUR_SHADE} strokeWidth="1.2" />
          </g>
        )}
        {!peek && pawToMouth && <ellipse cx="68" cy="149" rx="10" ry="6.5" fill={CREAM} />}

        {/* ── Cabeza ───────────────────────────────────────────────────────── */}
        <g className="mc-head" style={{ transformBox: "view-box", transformOrigin: "80px 96px" }}>
          {/* Orejas */}
          <g className={idle === "earL" ? "mc-ear-twitch" : ""} style={{ transformBox: "view-box", transformOrigin: "58px 48px", transform: earsDown ? "rotate(-24deg) translateY(4px)" : facing === "right" ? "scaleX(0.8)" : undefined, transition: "transform 0.3s ease-out" }}>
            <path d="M50 54 L 44 18 L 72 40 Z" fill={FUR} />
            <path d="M53 48 L 50 27 L 66 41 Z" fill={EAR_IN} />
            <path d="M48 24 L 46 18" stroke={STRIPE} strokeWidth="2" strokeLinecap="round" />
          </g>
          <g className={idle === "earR" ? "mc-ear-twitch" : ""} style={{ transformBox: "view-box", transformOrigin: "102px 48px", transform: earsDown ? "rotate(24deg) translateY(4px)" : facing === "left" ? "scaleX(0.8)" : undefined, transition: "transform 0.3s ease-out" }}>
            <path d="M110 54 L 116 18 L 88 40 Z" fill={FUR} />
            <path d="M107 48 L 110 27 L 94 41 Z" fill={EAR_IN} />
            <path d="M112 24 L 114 18" stroke={STRIPE} strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Cráneo */}
          <path d="M42 72 C 42 46, 58 34, 80 34 C 102 34, 118 46, 118 72 C 118 94, 102 104, 80 104 C 58 104, 42 94, 42 72 Z" fill={FUR} />
          {/* Mejillas esponjosas */}
          <path d="M42 78 L 36 86 L 46 88 Z M118 78 L 124 86 L 114 88 Z" fill={FUR} />

          {/* Rasgos: se corren hacia donde mira */}
          <g style={{ transform: "translateX(var(--fx))", transition: "transform 0.4s ease-out" }}>
            {/* La "M" de atigrada y rayas de mejillas */}
            <path d="M70 40 L 74 52 M80 38 L 80 52 M90 40 L 86 52" stroke={STRIPE} strokeWidth="3" strokeLinecap="round" />
            <path d="M44 70 L 55 72 M45 78 L 55 77 M116 70 L 105 72 M115 78 L 105 77" stroke={STRIPE} strokeWidth="2.6" strokeLinecap="round" />

            {/* Hocico */}
            <ellipse cx="80" cy="84" rx="16" ry="11" fill={CREAM} />
            <ellipse cx="62" cy="84" rx="6" ry="3.5" fill={BLUSH} opacity={eyes === "heart" || eyes === "happy" ? 0.7 : 0.35} />
            <ellipse cx="98" cy="84" rx="6" ry="3.5" fill={BLUSH} opacity={eyes === "heart" || eyes === "happy" ? 0.7 : 0.35} />

            {/* Ojos */}
            <Eyes kind={eyes} />

            {/* Nariz */}
            <path d="M75.5 78 L 84.5 78 L 80 83.5 Z" fill={NOSE} />

            {/* Boca */}
            <Mouth kind={mouth} />

            {/* Bigotes */}
            <g className="mc-whiskers" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" opacity="0.9">
              <path d="M64 84 L 38 79 M64 88 L 38 90 M96 84 L 122 79 M96 88 L 122 90" />
            </g>
          </g>
        </g>

        {/* ── Patas levantadas (festejo) o pata a la boca (se acicala) ──────── */}
        {!peek && pawsUp && (
          <g className="mc-paws-up" fill={FUR}>
            <path d="M54 112 C 44 100, 38 86, 36 72" stroke={FUR} strokeWidth="12" strokeLinecap="round" fill="none" />
            <path d="M106 112 C 116 100, 122 86, 124 72" stroke={FUR} strokeWidth="12" strokeLinecap="round" fill="none" />
            <circle cx="36" cy="70" r="7.5" fill={CREAM} />
            <circle cx="124" cy="70" r="7.5" fill={CREAM} />
          </g>
        )}
        {!peek && pawToMouth && (
          <g className="mc-groom">
            <path d="M98 128 C 104 112, 100 100, 92 94" stroke={FUR} strokeWidth="12" strokeLinecap="round" fill="none" />
            <circle cx="90" cy="93" r="7.5" fill={CREAM} />
          </g>
        )}

        {/* ── Asomada: solo las patitas agarradas al borde ─────────────────── */}
        {peek && (
          <g fill={CREAM}>
            <ellipse cx="58" cy="108" rx="11" ry="7" />
            <ellipse cx="102" cy="108" rx="11" ry="7" />
            <path d="M53 110 L 53 106 M58 111 L 58 106 M63 110 L 63 106 M97 110 L 97 106 M102 111 L 102 106 M107 110 L 107 106" stroke={FUR_SHADE} strokeWidth="1.2" />
          </g>
        )}
      </g>

      <Effects state={state} />
    </svg>
  );
}

function Eyes({ kind }: { kind: string }) {
  const L = 66;
  const R = 94;
  const Y = 68;
  if (kind === "closed")
    return (
      <g stroke={PUPIL} strokeWidth="3" strokeLinecap="round" fill="none">
        <path d={`M${L - 7} ${Y} Q ${L} ${Y + 6} ${L + 7} ${Y}`} />
        <path d={`M${R - 7} ${Y} Q ${R} ${Y + 6} ${R + 7} ${Y}`} />
      </g>
    );
  if (kind === "happy")
    return (
      <g stroke={PUPIL} strokeWidth="3.2" strokeLinecap="round" fill="none">
        <path d={`M${L - 7} ${Y + 2} Q ${L} ${Y - 7} ${L + 7} ${Y + 2}`} />
        <path d={`M${R - 7} ${Y + 2} Q ${R} ${Y - 7} ${R + 7} ${Y + 2}`} />
      </g>
    );
  if (kind === "heart")
    return (
      <g fill="#e24a5a" className="mc-heart-eyes">
        {[L, R].map((x) => (
          <path key={x} d={`M${x} ${Y + 6} C ${x - 9} ${Y}, ${x - 7} ${Y - 7}, ${x} ${Y - 3} C ${x + 7} ${Y - 7}, ${x + 9} ${Y}, ${x} ${Y + 6} Z`} />
        ))}
      </g>
    );
  if (kind === "sad")
    return (
      <g>
        {[L, R].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy={Y + 1} rx="6.5" ry="7" fill={EYE} />
            <ellipse cx={x} cy={Y + 2} rx="3" ry="5" fill={PUPIL} />
            <circle cx={x + 2} cy={Y - 1} r="1.6" fill="#fff" />
          </g>
        ))}
        <path d={`M${L - 8} ${Y - 8} L ${L + 6} ${Y - 5} M${R + 8} ${Y - 8} L ${R - 6} ${Y - 5}`} stroke={STRIPE} strokeWidth="2.6" strokeLinecap="round" />
      </g>
    );
  const wide = kind === "wide";
  const squint = kind === "squint";
  return (
    <g className={squint ? "" : "mc-blink"} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
      {[L, R].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={Y} rx={wide ? 8.5 : 7.5} ry={squint ? 4.5 : wide ? 9.5 : 8.5} fill={EYE} />
          <g style={{ transform: "translate(calc(var(--lx) + var(--mx, 0) * 2.6px), calc(var(--ly) + var(--my, 0) * 2.2px))", transition: "transform 0.35s ease-out" }}>
            {wide ? <circle cx={x} cy={Y} r="4.5" fill={PUPIL} /> : <ellipse cx={x} cy={Y} rx="3.6" ry={squint ? 3.5 : 6.2} fill={PUPIL} />}
            <circle cx={x + 2} cy={Y - 3.2} r="1.7" fill="#fff" />
          </g>
          {squint && <path d={`M${x - 8} ${Y - 4} L ${x + 8} ${Y - 5}`} stroke={FUR} strokeWidth="4" />}
        </g>
      ))}
    </g>
  );
}

function Mouth({ kind }: { kind: string }) {
  if (kind === "open")
    return (
      <g>
        <path d="M73 87 Q 80 101 87 87 Z" fill={MOUTH} />
        <path d="M76 94 Q 80 99 84 94 Q 80 91 76 94 Z" fill={TONGUE} />
      </g>
    );
  if (kind === "yawn")
    return (
      <g>
        <ellipse cx="80" cy="92" rx="8" ry="9" fill={MOUTH} />
        <ellipse cx="80" cy="96" rx="5" ry="4" fill={TONGUE} />
        <path d="M74 86 L 75 89 M86 86 L 85 89" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    );
  if (kind === "lick")
    return (
      <g>
        <path d="M80 84 L 80 87 M80 87 Q 76 90 73 87 M80 87 Q 84 90 87 87" stroke={PUPIL} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M78 89 Q 80 95 83 89 Z" fill={TONGUE} className="mc-lick" />
      </g>
    );
  if (kind === "flat") return <path d="M80 84 L 80 87 M74 90 Q 80 87 86 90" stroke={PUPIL} strokeWidth="1.8" fill="none" strokeLinecap="round" />;
  if (kind === "o")
    return (
      <g>
        <path d="M80 84 L 80 86" stroke={PUPIL} strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="80" cy="89.5" rx="2.6" ry="3" fill={MOUTH} />
      </g>
    );
  return <path d="M80 84 L 80 87 M80 87 Q 76 91 72.5 87.5 M80 87 Q 84 91 87.5 87.5" stroke={PUPIL} strokeWidth="1.8" fill="none" strokeLinecap="round" />;
}

/** Lo que flota alrededor: zetas, corazones, chispas, signo de pregunta, gota de nervios, notas. */
function Effects({ state }: { state: string }) {
  if (state === "sleeping")
    return (
      <g fill="#8e9bd6" fontFamily="Bricolage Grotesque, system-ui, sans-serif" fontWeight="800">
        <text x="112" y="40" fontSize="14" className="mc-z" style={{ animationDelay: "0s" }}>z</text>
        <text x="120" y="30" fontSize="18" className="mc-z" style={{ animationDelay: "0.8s" }}>z</text>
        <text x="130" y="18" fontSize="22" className="mc-z" style={{ animationDelay: "1.6s" }}>Z</text>
      </g>
    );
  if (state === "love" || state === "boop")
    return (
      <g fill="#e24a5a">
        {[
          [44, 30, 0],
          [118, 26, 0.25],
          [128, 50, 0.5],
          [34, 52, 0.7],
        ].map(([x, y, d], i) => (
          <path key={i} className="mc-float" style={{ animationDelay: `${d}s` }} transform={`translate(${x} ${y}) scale(${i % 2 ? 0.8 : 1})`} d="M0 6 C -9 0, -7 -7, 0 -3 C 7 -7, 9 0, 0 6 Z" />
        ))}
      </g>
    );
  if (state === "celebrate" || state === "celebrating" || state === "cheer")
    return (
      <g>
        {[
          [26, 40, "#f2c14e", 0],
          [134, 34, "#e2683f", 0.15],
          [20, 90, "#4fae8f", 0.3],
          [142, 80, "#f2c14e", 0.45],
          [80, 8, "#e2683f", 0.2],
        ].map(([x, y, c, d], i) => (
          <path
            key={i}
            className="mc-sparkle"
            style={{ animationDelay: `${d}s`, transformBox: "fill-box", transformOrigin: "center" }}
            transform={`translate(${x} ${y})`}
            d="M0 -8 L 2 -2 L 8 0 L 2 2 L 0 8 L -2 2 L -8 0 L -2 -2 Z"
            fill={c as string}
          />
        ))}
      </g>
    );
  if (state === "curious" || state === "thinking" || state === "think")
    return (
      <text x="120" y="34" fontSize="26" fontWeight="800" fill="#7d6bd1" fontFamily="Bricolage Grotesque, system-ui, sans-serif" className="mc-bob">
        ?
      </text>
    );
  if (state === "oops" || state === "sad")
    return <path d="M120 46 C 116 54, 116 60, 121 61 C 126 60, 125 54, 120 46 Z" fill="#7cc4f0" className="mc-drop" />;
  if (state === "meow")
    return (
      <g className="mc-pop">
        <rect x="104" y="6" width="54" height="26" rx="12" fill="#fff" stroke="#e2683f" strokeWidth="2" />
        <path d="M112 30 L 108 40 L 120 31 Z" fill="#fff" />
        <text x="131" y="24" fontSize="13" fontWeight="800" textAnchor="middle" fill="#e2683f" fontFamily="Bricolage Grotesque, system-ui, sans-serif">
          Miau!
        </text>
      </g>
    );
  if (state === "happy" || state === "talking")
    return (
      <g fill="#c79a3e" opacity="0.8" fontSize="14" fontFamily="system-ui">
        <text x="122" y="40" className="mc-note" style={{ animationDelay: "0.4s" }}>♪</text>
      </g>
    );
  return null;
}
