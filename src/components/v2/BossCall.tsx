import { useEffect, useState } from "react";
import { liveSupported } from "../../lib/liveSession";
import { useNavigate } from "react-router-dom";
import { Phone, PhoneOff, Volume2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { toScenario, type Situation } from "../../lib/situations";
import { playSound } from "../../lib/gameSound";
import { speak } from "../../lib/speech";
import { useVoicePrefs } from "../../lib/useVoicePrefs";
import { haptic } from "../Confetti";
import { tFor } from "../../i18n";

/**
 * La llamada del jefe: el último paso de cada sala se presenta como una
 * llamada entrante. Antes de atender, tres frases de la sala para tener a mano
 * (con audio). Atender abre el roleplay en vivo con el coach; colgar vuelve a
 * la sala.
 */
export default function BossCall({ pack, done }: { pack: Situation; done: boolean }) {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const navigate = useNavigate();
  const voice = useVoicePrefs();
  const [rings, setRings] = useState(0);
  const prep = pack.phrases.slice(0, 3);

  // Suena hasta tres veces, con vibración, y después espera en silencio.
  useEffect(() => {
    if (rings >= 3) return;
    const id = window.setTimeout(
      () => {
        playSound("ring");
        haptic([200, 120, 200]);
        setRings((r) => r + 1);
      },
      rings === 0 ? 400 : 2600
    );
    return () => window.clearTimeout(id);
  }, [rings]);

  const accept = () => {
    playSound("tap");
    navigate(liveSupported() ? "/live" : "/conversation", { state: { scenario: toScenario(pack), packId: pack.id } });
  };
  const decline = () => {
    playSound("tap");
    navigate(`/situations/${pack.id}`);
  };

  return (
    <section className="boss-call relative overflow-hidden rounded-3xl p-6 text-center" aria-labelledby="boss-caller">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-paper-muted">{done ? t("v2.call.again") : t("v2.call.incoming")}</p>

      <div className="relative mx-auto my-6 grid h-28 w-28 place-items-center" aria-hidden>
        <span className="call-ring absolute inset-0 rounded-full bg-gold-soft/30" />
        <span className="call-ring absolute inset-0 rounded-full bg-gold-soft/20" style={{ animationDelay: "0.6s" }} />
        <span className="relative grid h-24 w-24 place-items-center rounded-full bg-gold-soft font-display text-4xl font-extrabold text-ongold shadow-[0_6px_0_rgb(var(--gold))]">
          {pack.dialogue.otherRole.charAt(0).toUpperCase()}
        </span>
      </div>

      <h2 id="boss-caller" className="font-display text-2xl font-extrabold">
        {pack.dialogue.otherRole}
      </h2>
      <p className="mx-auto mt-1 max-w-sm text-sm text-paper-muted">{pack.roleplay.description}</p>

      <div className="mx-auto mt-6 max-w-sm rounded-2xl bg-ink-800/80 p-4 text-left ring-1 ring-ink-600">
        <p className="mb-2 text-xs font-semibold text-paper-muted">{t("v2.call.prep")}</p>
        <ul className="space-y-1.5">
          {prep.map((ph) => (
            <li key={ph.en}>
              <button
                type="button"
                onClick={() => speak(ph.en, { voiceName: voice.voiceName ?? undefined, rate: voice.voiceRate, lang: voice.voiceAccent })}
                className="flex w-full items-start gap-2 rounded-lg p-1.5 text-left transition hover:bg-ink-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral"
                aria-label={t("sitdetail.listenAria", { s: ph.en })}
              >
                <Volume2 size={16} className="mt-0.5 shrink-0 text-coral" aria-hidden />
                <span>
                  <span className="block text-sm font-semibold text-paper">{ph.en}</span>
                  <span className="block text-xs text-paper-faint">{ph.es}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8 flex items-start justify-center gap-14">
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={decline}
            className="grid h-16 w-16 place-items-center rounded-full bg-rose text-white shadow-[0_4px_0_rgb(var(--rose)/0.6)] transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose"
            aria-label={t("v2.call.decline")}
          >
            <PhoneOff size={26} aria-hidden />
          </button>
          <span className="text-xs text-paper-muted">{t("v2.call.decline")}</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={accept}
            className="call-accept grid h-16 w-16 place-items-center rounded-full bg-mint text-ink-900 shadow-[0_4px_0_rgb(var(--mint)/0.6)] transition active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-mint"
            aria-label={t("v2.call.accept")}
          >
            <Phone size={26} aria-hidden />
          </button>
          <span className="text-xs font-semibold text-paper">{t("v2.call.accept")}</span>
        </div>
      </div>
      <p className="mt-6 text-xs text-paper-faint">{t("v2.call.note")}</p>
    </section>
  );
}
