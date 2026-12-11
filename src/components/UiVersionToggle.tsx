import { useState } from "react";
import { Sparkles, Volume2, VolumeX } from "lucide-react";
import { setUiVersion, useUiVersion } from "../lib/uiVersion";
import { playSound, setSoundOn, soundOn } from "../lib/gameSound";
import { useAuth } from "../context/AuthContext";
import { tFor } from "../i18n";

/**
 * Interruptor entre la versión actual y la nueva (la Torre). Las dos usan los
 * mismos datos; solo cambia cómo se ve y se juega. En la nueva, además, se
 * puede apagar el sonido.
 */
export default function UiVersionToggle({ className = "" }: { className?: string }) {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const v = useUiVersion();
  const on = v === "v2";
  const [sound, setSound] = useState(soundOn);

  return (
    <div className={`card flex flex-col gap-3 p-4 ${className}`}>
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-coral/10 text-coral">
          <Sparkles size={20} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p id="ui-version-label" className="font-display text-sm font-bold">{t("v2.toggleTitle")}</p>
          <p className="text-xs text-paper-muted">{on ? t("v2.toggleOn") : t("v2.toggleOff")}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-labelledby="ui-version-label"
          onClick={() => setUiVersion(on ? "v1" : "v2")}
          className={`relative h-8 w-14 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral ${on ? "bg-coral" : "bg-ink-500"}`}
        >
          <span
            aria-hidden
            className={`absolute left-0 top-1 h-6 w-6 rounded-full bg-white shadow transition-transform duration-200 ease-spring ${on ? "translate-x-7" : "translate-x-1"}`}
          />
        </button>
      </div>
      {on && (
        <button
          type="button"
          onClick={() => {
            const next = !sound;
            setSoundOn(next);
            setSound(next);
            if (next) playSound("correct");
          }}
          aria-pressed={sound}
          className="flex items-center gap-2 self-start rounded-lg px-2 py-1 text-xs font-medium text-paper-muted hover:bg-ink-600 hover:text-paper"
        >
          {sound ? <Volume2 size={14} aria-hidden /> : <VolumeX size={14} aria-hidden />}
          {sound ? t("v2.soundOn") : t("v2.soundOff")}
        </button>
      )}
    </div>
  );
}
