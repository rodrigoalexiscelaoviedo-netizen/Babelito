/**
 * Voz natural ya grabada para las salas (inglés).
 *
 * Los textos fijos de cada situación se grabaron una sola vez (scripts/voice) y se
 * sirven como archivos de la app: sin clave, sin cuota y disponibles sin conexión
 * una vez que se abrió la sala. Lo que no está grabado sigue por naturalVoice.ts.
 */
import ids from "./roomVoiceIds.json";

/** Cambiar si se vuelve a grabar: cambia la carpeta y descarta lo guardado antes. */
export const VOICE_VERSION = "v1";
const CACHE_NAME = `babelito-voice-${VOICE_VERSION}`;
const RECORDED = new Set<string>(ids);

/** Igual que la limpieza de speak(): el identificador se calcula sobre lo que se lee. */
export function cleanSpoken(text: string): string {
  return text.replace(/\*\*/g, "").replace(/→/g, "").trim();
}

/** Identificador estable de una grabación (cyrb53 sobre quién habla + texto). */
export function clipId(text: string, alt: boolean): string {
  const s = `${alt ? "b" : "a"}|${cleanSpoken(text)}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** Dirección de la grabación, o null si ese texto o ese acento no están grabados. */
export function recordingUrl(text: string, lang: string, alt = false): string | null {
  const accent = lang.startsWith("en-US") ? "us" : lang === "en" || lang.startsWith("en-GB") ? "gb" : null;
  if (!accent) return null;
  const id = clipId(text, alt);
  return RECORDED.has(id) ? `/voice/${VOICE_VERSION}/${accent}/${id}.mp3` : null;
}

export function isAudio(res: Response): boolean {
  // El servidor responde la página principal a lo que no existe: solo vale si es audio.
  return res.ok && (res.headers.get("content-type") ?? "").startsWith("audio/");
}

export async function openCache(): Promise<Cache | null> {
  try {
    return typeof caches === "undefined" ? null : await caches.open(CACHE_NAME);
  } catch {
    return null; // navegación privada o sin espacio
  }
}

/** Grabación desde el dispositivo si ya se bajó; si no, de la red (y queda guardada). */
export async function loadRecording(url: string): Promise<Blob | null> {
  const cache = await openCache();
  const hit = await cache?.match(url);
  if (hit) return hit.blob();
  const res = await fetch(url);
  if (!isAudio(res)) return null;
  await cache?.put(url, res.clone()).catch(() => undefined);
  return res.blob();
}
