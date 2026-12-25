import { useParams, useSearchParams } from "react-router-dom";
import ImmersiveRoom, { type RoomMode } from "../components/v2/world/ImmersiveRoom";
import type { PinState } from "../components/v2/world/RoomScene";
import type { StepKey } from "../lib/situations";
import { roomFinds } from "../lib/roomObjects";

const STATES: Record<StepKey, PinState> = { phrases: "done", dialogue: "next", quiz: "todo", roleplay: "todo" };

/** Una sala suelta SOLO para desarrollo (/dev/room/:id/:mode?p=0-4&talk=1): revisar la escena sin iniciar sesión. */
export default function DevRoom() {
  const { id = "work-meetings", mode = "overview" } = useParams();
  const [q] = useSearchParams();
  const finds = roomFinds(id);
  const explore = mode === "explore" ? { finds, labels: Object.fromEntries(finds.map((f) => [f.key, [f.word.en, f.word.es] as [string, string]])), sparkles: [], onFind: () => undefined } : null;
  return (
    <div className="world-sky fixed inset-0">
      <ImmersiveRoom explore={explore} situationId={id} mode={mode as RoomMode} states={STATES} progress={Number(q.get("p") ?? 4)} onSelect={() => undefined} speaking={q.get("talk") ? "npc" : null} label={id} />
    </div>
  );
}
