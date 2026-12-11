import type { Theme } from "../../../lib/theme";

/**
 * Colores del mundo 3D. Salen de los tokens de la marca (index.css) para que la
 * escena y la interfaz hablen el mismo idioma en Día y en Noche.
 */
export interface WorldPalette {
  cobalt: string;
  cobaltLight: string;
  cobaltDeep: string;
  gold: string;
  goldDeep: string;
  goldLight: string;
  mint: string;
  grass: string;
  grassDeep: string;
  stone: string;
  window: string;
  windowEmissive: string;
  windowGlow: number;
  ink: string;
  paper: string;
  rose: string;
  ghost: string;
  floor: string;
  floorAlt: string;
  wall: string;
  wallSide: string;
  skyTop: string;
  skyBottom: string;
  hemiSky: string;
  hemiGround: string;
  hemi: number;
  sun: string;
  sunIntensity: number;
}

export const PALETTES: Record<Theme, WorldPalette> = {
  day: {
    cobalt: "#3047e5",
    cobaltLight: "#7d8cff",
    cobaltDeep: "#1e2ca0",
    gold: "#ffc23d",
    goldDeep: "#d99a12",
    goldLight: "#ffe08f",
    mint: "#0a8562",
    grass: "#3fd39f",
    grassDeep: "#0a8562",
    stone: "#24339f",
    window: "#e3e8ff",
    windowEmissive: "#000000",
    windowGlow: 0,
    ink: "#171a3a",
    paper: "#ffffff",
    rose: "#de3462",
    ghost: "#3047e5",
    floor: "#ffffff",
    floorAlt: "#e9ecfb",
    wall: "#c9d1ff",
    wallSide: "#aab5f5",
    skyTop: "#c9d3ff",
    skyBottom: "#f3f4fa",
    hemiSky: "#ffffff",
    hemiGround: "#8f9be6",
    hemi: 1.5,
    sun: "#fff3dc",
    sunIntensity: 2.2,
  },
  night: {
    cobalt: "#4a5be0",
    cobaltLight: "#7d8cff",
    cobaltDeep: "#2a3496",
    gold: "#ffd166",
    goldDeep: "#e0a321",
    goldLight: "#ffe7a8",
    mint: "#3ddba8",
    grass: "#1f9a74",
    grassDeep: "#0d5c45",
    stone: "#232a6e",
    window: "#ffd77a",
    windowEmissive: "#ffc23d",
    windowGlow: 0.9,
    ink: "#2a2f66",
    paper: "#eef0ff",
    rose: "#ff7a98",
    ghost: "#a4aad6",
    floor: "#2b3170",
    floorAlt: "#252a63",
    wall: "#3a4290",
    wallSide: "#30377c",
    skyTop: "#0b0e2a",
    skyBottom: "#29306a",
    hemiSky: "#9aa6ff",
    hemiGround: "#141838",
    hemi: 0.9,
    sun: "#c9d3ff",
    sunIntensity: 1.3,
  },
};
