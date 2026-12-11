/**
 * Sonidos de juego sintetizados con Web Audio: sin archivos que descargar y sin
 * latencia. Cortos y suaves, para acompañar una acción y no para llamar la atención.
 * Se pueden apagar (se recuerda en el dispositivo).
 */
export type GameSound = "correct" | "wrong" | "brick" | "celebrate" | "tap" | "ring";

const MUTE_KEY = "babelito:sound";
let ctx: AudioContext | null = null;

export function soundOn(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    window.localStorage.setItem(MUTE_KEY, on ? "on" : "off");
  } catch {
    /* sin almacenamiento */
  }
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  // iPhone no deja sonar nada hasta un toque: se reanuda en cada uso.
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Una nota con ataque corto y caída exponencial. */
function note(a: AudioContext, freq: number, start: number, dur: number, opts: { type?: OscillatorType; gain?: number; glideTo?: number } = {}) {
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = opts.type ?? "sine";
  osc.frequency.setValueAtTime(freq, start);
  if (opts.glideTo) osc.frequency.exponentialRampToValueAtTime(opts.glideTo, start + dur);
  const peak = opts.gain ?? 0.14;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(a.destination);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

export function playSound(sound: GameSound) {
  if (!soundOn()) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.01;
  try {
    switch (sound) {
      case "correct": // dos notas que suben (mi–la)
        note(a, 659, t, 0.12, { type: "triangle" });
        note(a, 880, t + 0.08, 0.2, { type: "triangle" });
        break;
      case "wrong": // un "uh" grave que baja, sin castigar
        note(a, 240, t, 0.22, { type: "sine", gain: 0.12, glideTo: 170 });
        break;
      case "brick": // el ladrillo que cae: golpe grave y un clic
        note(a, 140, t, 0.16, { type: "sine", gain: 0.22, glideTo: 70 });
        note(a, 1800, t, 0.03, { type: "square", gain: 0.03 });
        break;
      case "celebrate": // arpegio do–mi–sol–do
        [523, 659, 784, 1047].forEach((f, i) => note(a, f, t + i * 0.09, 0.3, { type: "triangle", gain: 0.12 }));
        break;
      case "tap":
        note(a, 1200, t, 0.04, { type: "sine", gain: 0.05 });
        break;
      case "ring": // timbre de teléfono: dos trinos cortos
        for (let k = 0; k < 2; k++) for (let j = 0; j < 6; j++) note(a, j % 2 ? 1180 : 940, t + k * 0.5 + j * 0.055, 0.05, { type: "triangle", gain: 0.07 });
        break;
    }
  } catch {
    /* el audio nunca rompe la app */
  }
}

/**
 * Nota de racha: cada acierto seguido suena un semitono más agudo (como en los
 * juegos de puzzles), hasta una octava. Va encima del sonido de acierto.
 */
export function playCombo(combo: number) {
  if (!soundOn() || combo < 2) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.16;
  const f = 880 * Math.pow(2, Math.min(12, combo - 1) / 12);
  try {
    note(a, f, t, 0.14, { type: "triangle", gain: 0.08 });
    note(a, f * 1.5, t + 0.06, 0.16, { type: "sine", gain: 0.05 });
  } catch {
    /* el audio nunca rompe la app */
  }
}
