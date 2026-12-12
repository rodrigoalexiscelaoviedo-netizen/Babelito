/**
 * Dónde queda la pantalla de la máquina del arcade, en fracciones de la vista.
 * La escena 3D y la interfaz del juego (DOM) usan las mismas cifras para que la
 * interfaz quede justo encima de la pantalla. Sin three: se importa desde el DOM.
 */
export const SCREEN = { top: 0.2, bottom: 0.16, side: 0.045 };
/** Franja de la marquesina (debajo de la barra de arriba). */
export const MARQUEE = { center: 0.135, height: 0.075, bulbs: 0.088 };

export interface CabinetHit {
  ok: boolean;
  n: number;
}
