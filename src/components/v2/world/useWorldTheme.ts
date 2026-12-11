import { useEffect, useState } from "react";
import { currentTheme, type Theme } from "../../../lib/theme";

/** El tema activo (Día o Noche), actualizado en vivo cuando la persona lo cambia. */
export function useWorldTheme(): Theme {
  const [theme, setTheme] = useState<Theme>(() => currentTheme());
  useEffect(() => {
    const obs = new MutationObserver(() => setTheme(currentTheme()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);
  return theme;
}

/** true si la persona pidió menos movimiento en su sistema. */
export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

let webglCache: boolean | null = null;
/** ¿Puede este dispositivo dibujar 3D? Si no, se usa la versión plana. */
export function canWebGL(): boolean {
  if (webglCache !== null) return webglCache;
  try {
    const c = document.createElement("canvas");
    webglCache = !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webglCache = false;
  }
  return webglCache;
}
