import type { ComponentType } from "react";
import type { StepKey } from "../../../lib/situations";
import type { WorldPalette } from "./palette";
import MeetingRoom from "./MeetingRoom";

export interface RoomSetProps {
  /** Paleta ya apagada según el progreso de la sala. */
  p: WorldPalette;
  /** Apaga un color propio del decorado igual que la paleta. */
  tone: (hex: string) => string;
  night: boolean;
  /** Primera persona: hace falta techo. */
  fp: boolean;
  exploring: boolean;
  pick: (k: StepKey) => void;
}

/**
 * Decorados propios. Una sala que está aquí reemplaza la pizarra, los muebles y
 * los adornos genéricos por los suyos; las demás siguen con roomKits.ts.
 */
export const ROOM_SETS: Record<string, { Scene: ComponentType<RoomSetProps>; seated: boolean }> = {
  "work-meetings": { Scene: MeetingRoom, seated: true },
};
