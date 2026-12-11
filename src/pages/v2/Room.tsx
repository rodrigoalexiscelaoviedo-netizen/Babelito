import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, BookOpenText, Check, Headphones, ListChecks, Phone, Star, Target } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { SITUATIONS_CA } from "../../lib/situationsDataCa";
import { QUIZ_PASS_PERCENT, getSituation, loadProgress, nextStep, stepDone, stepsCount, type SituationSteps, type StepKey } from "../../lib/situations";
import { SITUATION_ICONS } from "../../components/situationIcons";
import { canWebGL } from "../../components/v2/world/useWorldTheme";
import type { PinState } from "../../components/v2/world/RoomScene";
import { roomStars } from "./Path";
import { tFor } from "../../i18n";

const RoomScene = lazy(() => import("../../components/v2/world/RoomScene"));

const ORDER: StepKey[] = ["phrases", "dialogue", "quiz", "roleplay"];
const STEP_ICON: Record<StepKey, typeof Check> = { phrases: BookOpenText, dialogue: Headphones, quiz: ListChecks, roleplay: Phone };
const STEP_TITLE: Record<StepKey, string> = { phrases: "sitdetail.learn", dialogue: "sitdetail.listen", quiz: "sitdetail.quiz", roleplay: "sitdetail.speak" };

/**
 * Una situación en la versión nueva: una habitación en 3D con cuatro puestos.
 * Tocas un puesto (o su chip de abajo), ves qué toca hacer ahí y entras al paso.
 * El paso en sí sigue siendo el de siempre (SituationDetail con ?step=).
 */
export default function Room() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const pack = profile?.learning_language === "ca" ? SITUATIONS_CA.find((s) => s.id === id) : getSituation(id);
  const [steps, setSteps] = useState<SituationSteps>({});
  const [loaded, setLoaded] = useState(false);
  const [selected, setSelected] = useState<StepKey>("phrases");
  const [webgl] = useState(canWebGL);
  const [cheer, setCheer] = useState(0);

  useEffect(() => {
    if (!profile || !pack) return;
    let alive = true;
    void loadProgress(profile.id)
      .then((all) => {
        if (!alive) return;
        const mine = all[pack.id]?.steps ?? {};
        setSteps(mine);
        setSelected(nextStep(mine) ?? "phrases");
        // ¿Volvés con un paso nuevo hecho? Se festeja una vez.
        const key = `babelito:v2:room:${pack.id}`;
        const now = stepsCount(mine);
        try {
          const before = Number(window.sessionStorage.getItem(key) ?? now);
          if (now > before) setCheer((c) => c + 1);
          window.sessionStorage.setItem(key, String(now));
        } catch {
          /* sin almacenamiento */
        }
      })
      .catch(() => null)
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [profile, pack]);

  const next = nextStep(steps);
  const states = useMemo(() => {
    const out = {} as Record<StepKey, PinState>;
    for (const k of ORDER) out[k] = stepDone(steps, k) ? "done" : k === next ? "next" : "todo";
    return out;
  }, [steps, next]);

  if (!pack) return <Navigate to="/situations" replace />;

  const Icon = SITUATION_ICONS[pack.icon] ?? Target;
  const done = stepsCount(steps);
  const stars = roomStars(done);
  const isDone = stepDone(steps, selected);
  const body =
    selected === "phrases"
      ? t("v2.room.phrasesBody", { p: pack.phrases.length, w: pack.words.length })
      : selected === "dialogue"
        ? t("v2.room.dialogueBody", { r: pack.dialogue.otherRole.toLowerCase() })
        : selected === "quiz"
          ? t("v2.room.quizBody", { n: QUIZ_PASS_PERCENT })
          : t("v2.room.roleplayBody", { r: pack.dialogue.otherRole.toLowerCase() });
  const SelIcon = STEP_ICON[selected];
  const go = () => navigate(`/situations/${pack.id}?step=${selected}`);

  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <Link to="/situations" className="mb-3 inline-flex items-center gap-1.5 text-xs text-paper-muted transition hover:text-paper">
        <ArrowLeft size={14} /> {t("v2.room.back")}
      </Link>

      <header className="mb-3 flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-coral/15 text-coral" aria-hidden>
          <Icon size={22} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="eyebrow">{t("v2.room.eyebrow", { l: pack.level })}</p>
          <h1 className="page-title">{pack.title}</h1>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 pt-1">
          <span className="flex gap-0.5" aria-label={t("v2.room.progress", { n: done })}>
            {[0, 1, 2].map((i) => (
              <Star key={i} size={16} className={i < stars ? "fill-gold-soft text-gold-soft" : "text-ink-500"} aria-hidden />
            ))}
          </span>
          <span className="text-xs font-semibold text-paper-muted">{t("v2.room.progress", { n: done })}</span>
        </div>
      </header>

      <section className="world-sky relative -mx-4 overflow-hidden sm:mx-0 sm:rounded-3xl">
        {webgl ? (
          <Suspense fallback={<div style={{ height: 340 }} />}>
            <RoomScene situationId={pack.id} states={states} selected={selected} onSelect={setSelected} celebrate={done === 4} cheer={cheer} height={340} label={t("v2.room.label", { s: pack.title })} />
          </Suspense>
        ) : (
          <div className="grid h-40 place-items-center">
            <Icon size={56} className="text-paper-muted" aria-hidden />
          </div>
        )}
        <p className="pointer-events-none absolute left-4 top-3 rounded-full bg-ink-900/70 px-3 py-1 text-xs font-semibold text-paper-muted backdrop-blur-sm">{t("v2.room.hint")}</p>
      </section>

      {/* Hoja inferior: los cuatro pasos y el elegido */}
      <section className="card relative z-10 -mt-6 p-4 sm:mt-4" aria-label={t("v2.room.stepsLabel")}>
        <div className="mb-4 grid grid-cols-4 gap-2" role="tablist" aria-label={t("v2.room.stepsLabel")}>
          {ORDER.map((k, i) => {
            const S = STEP_ICON[k];
            const st = states[k];
            const on = selected === k;
            return (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setSelected(k)}
                className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-[11px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral ${
                  on ? "border-coral bg-ink-700 text-paper" : "border-ink-600 bg-ink-800 text-paper-muted hover:bg-ink-700"
                }`}
              >
                <span
                  className={`grid h-7 w-7 place-items-center rounded-full ${
                    st === "done" ? "bg-mint text-ink-900" : k === "roleplay" ? "bg-gold-soft text-ink-900" : st === "next" ? "bg-coral text-ink-900" : "bg-ink-600 text-paper-muted"
                  }`}
                  aria-hidden
                >
                  {st === "done" ? <Check size={15} strokeWidth={3} /> : <span>{i + 1}</span>}
                </span>
                <span className="flex items-center gap-1">
                  <S size={12} aria-hidden /> {t(STEP_TITLE[k])}
                </span>
              </button>
            );
          })}
        </div>

        {done === 4 ? <p className="mb-3 text-center font-display text-base font-bold text-mint">{t("v2.room.allDone")}</p> : null}

        <div className="flex items-start gap-3">
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${isDone ? "bg-mint/15 text-mint" : "bg-coral/15 text-coral"}`} aria-hidden>
            <SelIcon size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="eyebrow">{isDone ? t("v2.room.done") : selected === next ? t("v2.room.next") : t("sitdetail.stepsLabel")}</p>
            <h2 className="font-display text-lg font-bold text-paper">{t(STEP_TITLE[selected])}</h2>
            <p className="text-sm text-paper-muted">{body}</p>
          </div>
        </div>

        <button type="button" onClick={go} disabled={!loaded} className={`${isDone ? "btn-ghost" : "btn-coral"} mt-4 w-full py-3.5 text-base`}>
          {isDone ? t("v2.room.again") : t("v2.room.start")}
        </button>
      </section>
    </div>
  );
}
