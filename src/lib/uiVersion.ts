import { useSyncExternalStore } from "react";

/**
 * Versión de la interfaz: "v1" (la actual) o "v2" (el rediseño de la Torre, en
 * prueba). Se elige con un interruptor y se recuerda en este dispositivo; las dos
 * versiones usan los mismos datos. Ver docs/DISENO-v2-torre.md.
 */
export type UiVersion = "v1" | "v2";

const KEY = "babelito:ui";
const EVENT = "babelito:ui-change";

export function currentUiVersion(): UiVersion {
  try {
    return window.localStorage.getItem(KEY) === "v2" ? "v2" : "v1";
  } catch {
    return "v1";
  }
}

/** Marca la versión en <html> para que el CSS pueda distinguirlas. */
export function applyUiVersion(v: UiVersion = currentUiVersion()) {
  if (typeof document !== "undefined") document.documentElement.dataset.ui = v;
}

export function setUiVersion(v: UiVersion) {
  try {
    window.localStorage.setItem(KEY, v);
  } catch {
    /* sin almacenamiento: vale solo para esta visita */
  }
  applyUiVersion(v);
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function useUiVersion(): UiVersion {
  return useSyncExternalStore(subscribe, currentUiVersion, () => "v1");
}
