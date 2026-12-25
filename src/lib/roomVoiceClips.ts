/**
 * Qué textos de las salas se graban, y cómo se guardan en el dispositivo.
 * Va aparte de roomVoice.ts para no cargar todo el contenido al abrir la app.
 */
import { OBJECT_WORDS, roomFinds, type ObjectWord } from "./roomObjects";
import { clipId, isAudio, openCache, recordingUrl } from "./roomVoice";
import { SITUATIONS, type Situation } from "./situationsData";

export interface Clip {
  text: string;
  /** Lo dice el otro personaje (no la voz principal). */
  alt: boolean;
  /** Situación y puesto de quien lo dice, para darle una voz acorde a su aspecto. */
  by?: { situation: string; slot: "dialogue" | "roleplay" };
}

/** Todo lo que una sala lee en voz alta. */
export function situationClips(s: Situation): Clip[] {
  const out: Clip[] = [];
  for (const p of [...s.phrases, ...s.words]) out.push({ text: p.en, alt: false });
  for (const l of s.dialogue.lines) {
    out.push(l.who === "other" ? { text: l.en, alt: true, by: { situation: s.id, slot: "dialogue" } } : { text: l.en, alt: false });
  }
  for (const q of s.quiz) for (const o of [q.right, ...q.wrong]) out.push({ text: o, alt: false });
  out.push({ text: s.roleplay.opening, alt: true, by: { situation: s.id, slot: "roleplay" } });
  return out;
}

/** Los objetos de «Mirar alrededor» se dicen con las dos voces. */
export function objectClips(words: ObjectWord[] = Object.values(OBJECT_WORDS)): Clip[] {
  return words.flatMap((w) => [
    { text: w.en, alt: false },
    { text: w.en, alt: true },
  ]);
}

/** Lista completa para grabar, sin repetidos. */
export function allClips(): Array<Clip & { id: string }> {
  const seen = new Map<string, Clip & { id: string }>();
  for (const c of [...SITUATIONS.flatMap(situationClips), ...objectClips()]) {
    const id = clipId(c.text, c.alt);
    if (!seen.has(id)) seen.set(id, { ...c, id });
  }
  return [...seen.values()];
}

/** Guarda en el dispositivo todo el audio de una sala, de a poco, para usarla sin conexión. */
export async function saveRoomAudio(s: Situation, lang: string): Promise<void> {
  const cache = await openCache();
  if (!cache) return;
  const urls = [...new Set([...situationClips(s), ...objectClips(roomFinds(s.id).map((f) => f.word))].map((c) => recordingUrl(c.text, lang, c.alt)))].filter((u): u is string => !!u);
  const next = async (): Promise<void> => {
    for (let url = urls.shift(); url; url = urls.shift()) {
      if (await cache.match(url)) continue;
      const res = await fetch(url);
      if (isAudio(res)) await cache.put(url, res);
    }
  };
  await Promise.all([next(), next(), next()]).catch(() => undefined);
}
