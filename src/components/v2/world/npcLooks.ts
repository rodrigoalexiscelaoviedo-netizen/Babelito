/**
 * Aspecto de los personajes. Cada situación y puesto tiene siempre a la misma
 * persona (se elige por su nombre, no al azar), y las tres de una sala no se repiten.
 */
export type HairStyle = "short" | "bun" | "long" | "curly" | "bald";

export interface NpcLook {
  skin: string;
  hair: string;
  style: HairStyle;
  glasses: boolean;
}

const LOOKS: NpcLook[] = [
  { skin: "#f2c6a0", hair: "#4a2f22", style: "short", glasses: false },
  { skin: "#8d5a3b", hair: "#1f1715", style: "curly", glasses: false },
  { skin: "#e3aa7d", hair: "#2a1c18", style: "long", glasses: false },
  { skin: "#f6d3b6", hair: "#b5652f", style: "bun", glasses: true },
  { skin: "#6f4430", hair: "#17110f", style: "short", glasses: true },
  { skin: "#d59a6c", hair: "#8d8f98", style: "bald", glasses: false },
  { skin: "#f4ccab", hair: "#d8a548", style: "long", glasses: true },
  { skin: "#b97a50", hair: "#2b1d19", style: "bun", glasses: false },
];

/** Quien acompaña en un decorado sin tener un puesto propio. */
export const LOOK_EXTRA: NpcLook = { skin: "#e8b48c", hair: "#5b3523", style: "long", glasses: false };

const SLOT = { quiz: 0, dialogue: 3, roleplay: 6 } as const;

export function npcLook(situationId: string, slot: keyof typeof SLOT): NpcLook {
  let h = 0;
  for (const c of situationId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return LOOKS[(h + SLOT[slot]) % LOOKS.length];
}
