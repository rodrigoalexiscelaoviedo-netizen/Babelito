import { useMaicaEvents } from "../lib/maicaBus";
import { playSound } from "../lib/gameSound";
import { haptic } from "./Confetti";

/**
 * Capa de sensaciones de la versión nueva: cada evento de Maica (acierto, error,
 * logro) suena y vibra. No dibuja nada.
 */
export default function GameFeedback({ enabled }: { enabled: boolean }) {
  useMaicaEvents((s) => {
    if (s.event === "cheer") {
      playSound("correct");
      haptic(12);
    } else if (s.event === "oops") {
      playSound("wrong");
      haptic([30, 50, 30]);
    } else if (s.event === "celebrate") {
      playSound("celebrate");
      haptic([20, 70, 30]);
    }
  }, enabled);
  return null;
}
