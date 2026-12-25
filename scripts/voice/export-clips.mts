/**
 * Lista de textos a grabar.  Uso: npx vite-node scripts/voice/export-clips.mts salida.json
 * Voces: una principal (quien aprende) y otra por personaje, según su aspecto en la sala.
 */
import { writeFileSync } from "node:fs";
import { allClips } from "../../src/lib/roomVoiceClips";
import { npcLook } from "../../src/components/v2/world/npcLooks";

const out = allClips().map(({ id, text, alt, by }) => {
  const style = by ? npcLook(by.situation, by.slot).style : "short";
  const role = !alt ? "main" : style === "long" || style === "bun" ? "woman" : "man";
  return { id, text, role };
});
const file = process.argv.at(-1)!;
writeFileSync(file, JSON.stringify(out, null, 1));
// La app solo pide las grabaciones de esta lista.
writeFileSync("src/lib/roomVoiceIds.json", JSON.stringify(out.map((c) => c.id).sort()) + "\n");
console.log(out.length, "textos,", out.reduce((n, c) => n + c.text.length, 0), "caracteres");
