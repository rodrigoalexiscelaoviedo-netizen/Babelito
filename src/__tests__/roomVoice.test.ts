import { afterEach, describe, expect, it, vi } from "vitest";
import ids from "../lib/roomVoiceIds.json";
import { clipId, loadRecording, recordingUrl } from "../lib/roomVoice";
import { allClips, situationClips } from "../lib/roomVoiceClips";
import { SITUATIONS } from "../lib/situationsData";

/** Archivos de audio que hay de verdad en public/ (solo los nombres, sin cargarlos). */
const FILES = Object.keys(import.meta.glob("/public/voice/v1/*/*.mp3", { query: "?url" }));
const recorded = (accent: string) => FILES.filter((f) => f.includes(`/v1/${accent}/`)).map((f) => f.split("/").pop()!.replace(".mp3", "")).sort();

describe("voz grabada de las salas", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("todos los textos de las 18 salas tienen su grabación, en los dos acentos", () => {
    const wanted = allClips().map((c) => c.id).sort();
    expect([...ids].sort()).toEqual(wanted);
    for (const accent of ["gb", "us"]) {
      const files = recorded(accent);
      expect(wanted.filter((id) => !files.includes(id))).toEqual([]);
      expect(files.filter((id) => !wanted.includes(id))).toEqual([]);
    }
  });

  it("no hay dos textos distintos con el mismo archivo", () => {
    const seen = new Map<string, string>();
    for (const c of SITUATIONS.flatMap(situationClips)) {
      const id = clipId(c.text, c.alt);
      expect(seen.get(id) ?? c.text).toBe(c.text);
      seen.set(id, c.text);
    }
  });

  it("respeta el acento elegido y no cubre catalán ni textos nuevos", () => {
    const text = SITUATIONS[0].phrases[0].en;
    expect(recordingUrl(text, "en-GB")).toMatch(/\/gb\//);
    expect(recordingUrl(text, "en-US")).toMatch(/\/us\//);
    expect(recordingUrl(text, "en-AU")).toBeNull();
    expect(recordingUrl(text, "ca-ES")).toBeNull();
    expect(recordingUrl("Something the AI just wrote.", "en-GB")).toBeNull();
    expect(FILES).toContain(`/public${recordingUrl(text, "en-GB")}`);
  });

  it("si el servidor devuelve la página en vez del audio, no la usa", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>", { headers: { "content-type": "text/html" } })));
    expect(await loadRecording("/voice/v1/gb/x.mp3")).toBeNull();
  });
});
