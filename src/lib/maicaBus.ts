import { useEffect, useRef } from "react";

/**
 * Lo que pasa en la app y a lo que Maica reacciona. Cualquier pantalla emite;
 * las Maica que escuchan (la de Inicio y la compañera de la esquina) reaccionan.
 */
export type MaicaEvent =
  | "cheer" // algo salió bien (un tilde, una respuesta correcta)
  | "celebrate" // un logro grande (cerrar el día, subir de nivel, un logro)
  | "oops" // algo salió mal (respuesta incorrecta)
  | "love" // cariño (la tocaron, completó algo con constancia)
  | "think"; // esperando una respuesta de la IA

export interface MaicaSignal {
  event: MaicaEvent;
  /** Lo que dice en su globo, si corresponde. */
  say?: string;
}

const target = typeof window !== "undefined" ? new EventTarget() : null;

export function maicaEmit(event: MaicaEvent, say?: string) {
  target?.dispatchEvent(new CustomEvent<MaicaSignal>("maica", { detail: { event, say } }));
}

/** Escucha los eventos de Maica mientras el componente está montado. */
export function useMaicaEvents(onSignal: (s: MaicaSignal) => void, enabled = true) {
  const ref = useRef(onSignal);
  useEffect(() => {
    ref.current = onSignal;
  });
  useEffect(() => {
    if (!enabled || !target) return;
    const handler = (e: Event) => ref.current((e as CustomEvent<MaicaSignal>).detail);
    target.addEventListener("maica", handler);
    return () => target.removeEventListener("maica", handler);
  }, [enabled]);
}
