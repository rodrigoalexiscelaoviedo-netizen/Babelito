import { saveRoomAudio } from "../../lib/roomVoiceClips";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, BookOpenText, Check, Headphones, ListChecks, Phone, ScanEye, Star } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { SITUATIONS_CA } from "../../lib/situationsDataCa";
import { EXPLORE_XP, getSituation, loadProgress, nextStep, saveStep, stepDone, stepsCount, type SituationSteps, type StepKey } from "../../lib/situations";
import { addToReview, getDueItems } from "../../lib/srs";
import { awardXp } from "../../lib/xp";
import { speak } from "../../lib/speech";
import { useVoicePrefs } from "../../lib/useVoicePrefs";
import { useHistoryBack } from "../../lib/useHistoryBack";
import { playSound } from "../../lib/gameSound";
import { canWebGL } from "../../components/v2/world/useWorldTheme";
import type { PinState } from "../../components/v2/world/RoomScene";
import type { Card3DData, RoomMode } from "../../components/v2/world/ImmersiveRoom";
import type { NpcReaction } from "../../components/v2/world/Npc";
import { CallHud, HudPanel, PhrasesHud, QuizHud, TalkHud } from "../../components/v2/room/StepHuds";
import { ExploreHud, useExplore } from "../../components/v2/room/ExploreHud";
import { roomStars } from "./Path";
import { tFor } from "../../i18n";
import SituationDetail from "../SituationDetail";

const ImmersiveRoom = lazy(() => import("../../components/v2/world/ImmersiveRoom"));

const ORDER: StepKey[] = ["phrases", "dialogue", "quiz", "roleplay"];
const STEP_ICON: Record<StepKey, typeof Check> = { phrases: BookOpenText, dialogue: Headphones, quiz: ListChecks, roleplay: Phone };
const STEP_TITLE: Record<StepKey, string> = { phrases: "sitdetail.learn", dialogue: "sitdetail.listen", quiz: "sitdetail.quiz", roleplay: "sitdetail.speak" };

/**
 * Una situación en la versión nueva: la sala en 3D a pantalla completa. Desde
 * la vista general eliges un puesto y la cámara te lleva a primera persona
 * delante del personaje (o de la pizarra); el paso se juega ahí mismo, con la
 * interfaz encima de la escena. Cada paso hecho le devuelve color a la sala.
 */
export default function Room() {
  const { id } = useParams();
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const pack = profile?.learning_language === "ca" ? SITUATIONS_CA.find((s) => s.id === id) : getSituation(id);
  const prefs = useVoicePrefs();
  const lang = profile?.learning_language === "ca" ? "ca-ES" : "en-GB";
  const [webgl] = useState(canWebGL);
  const [steps, setSteps] = useState<SituationSteps>({});
  const [loaded, setLoaded] = useState(false);
  const [mode, setMode] = useState<RoomMode>("overview");
  const [speaking, setSpeaking] = useState(false);
  const [reaction, setReaction] = useState<NpcReaction | undefined>();
  const [card, setCard] = useState<Card3DData | null>(null);
  const [flipped, setFlipped] = useState(false);
  const flipFn = useRef<() => void>(() => undefined);
  const [cheer, setCheer] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useHistoryBack(mode !== "overview", () => setMode("overview"));

  useEffect(() => {
    if (!profile || !pack) return;
    let alive = true;
    void loadProgress(profile.id)
      .then((all) => alive && setSteps(all[pack.id]?.steps ?? {}))
      .catch(() => null)
      .finally(() => alive && setLoaded(true));
    return () => {
      alive = false;
    };
  }, [profile, pack]);

  const say = useCallback(
    (text: string, onEnd?: () => void, alt = false) => speak(text, { voiceName: prefs.voiceName ?? undefined, rate: prefs.voiceRate, lang: prefs.voiceAccent || lang, alt, onEnd }),
    [prefs.voiceName, prefs.voiceRate, prefs.voiceAccent, lang]
  );
  // El audio de la sala queda en el dispositivo: la próxima vez funciona sin conexión.
  useEffect(() => {
    if (pack) void saveRoomAudio(pack, prefs.voiceAccent || lang);
  }, [pack, prefs.voiceAccent, lang]);
  // Palabras de esta sala que te toca repasar hoy: sus objetos brillan en rosa.
  const [dueWords, setDueWords] = useState<string[]>([]);
  useEffect(() => {
    if (!profile || !pack) return;
    let alive = true;
    void getDueItems(profile.id, profile.learning_language || "en")
      .then((items) => alive && setDueWords(items.filter((i) => i.source_ref === `room:${pack.id}`).map((i) => i.content.toLowerCase())))
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, [profile, pack]);
  const [exSaving, setExSaving] = useState(false);
  const [exSaved, setExSaved] = useState(false);
  const saveObjects = async () => {
    if (!profile || !pack) return;
    setExSaving(true);
    const l = profile.learning_language || "en";
    await Promise.all(ex.finds.map((f) => addToReview(profile.id, { item_type: "word", content: ex.word(f), prompt: f.word.es, source_ref: `room:${pack.id}` }, l)));
    setExSaving(false);
    setExSaved(true);
  };
  const react = useCallback((kind: NpcReaction["kind"]) => setReaction((r) => ({ kind, n: (r?.n ?? 0) + 1 })), []);

  const record = useCallback(
    async (patch: Partial<SituationSteps>) => {
      if (!profile || !pack) return;
      const before = stepsCount(steps);
      setSteps((prev) => ({ ...prev, ...patch, quiz: Math.max(prev.quiz ?? 0, patch.quiz ?? 0) || undefined }));
      const res = await saveStep(profile.id, pack.id, patch);
      if (res) {
        setSteps(res.steps);
        if (stepsCount(res.steps) > before) setCheer((c) => c + 1);
      }
    },
    [profile, pack, steps]
  );

  const onExploreDone = useCallback(() => {
    if (!profile || !pack) return;
    void record({ explore: true });
    void awardXp(profile.id, { source: "situation", refKey: `explore:${pack.id}`, amount: EXPLORE_XP, meta: { pack: pack.id, bonus: "explore" } });
  }, [profile, pack, record]);
  const ex = useExplore(pack?.id ?? "", profile?.learning_language, say, dueWords, onExploreDone);

  const saveWords = async () => {
    if (!profile || !pack) return;
    setSaving(true);
    const l = profile.learning_language || "en";
    const jobs = [
      ...pack.phrases.map((p) => addToReview(profile.id, { item_type: "chunk", content: p.en, prompt: p.es, source_ref: `situation:${pack.id}` }, l)),
      ...pack.words.map((w) => addToReview(profile.id, { item_type: "word", content: w.en, prompt: w.es, source_ref: `situation:${pack.id}` }, l)),
    ];
    const results = await Promise.all(jobs);
    setSaving(false);
    setSaved(true);
    if (results.some((r) => r !== "error")) void record({ phrases: true });
    // Después de guardar se sigue: vuelve a la sala, con el próximo paso sugerido.
    setMode("overview");
  };

  const next = nextStep(steps);
  const states = useMemo(() => {
    const out = {} as Record<StepKey, PinState>;
    for (const k of ORDER) out[k] = stepDone(steps, k) ? "done" : k === next ? "next" : "todo";
    return out;
  }, [steps, next]);

  const enter = (k: StepKey) => {
    playSound("tap");
    setCard(null);
    setSpeaking(false);
    setMode(k);
  };

  if (!pack) return <Navigate to="/situations" replace />;
  // Sin 3D: los pasos de siempre.
  if (!webgl) return <SituationDetail />;

  const done = stepsCount(steps);
  const stars = roomStars(done);
  const suggested = next ?? "phrases";
  const SugIcon = STEP_ICON[suggested];

  return (
    <div className="world-sky fixed inset-0 z-[60] overflow-hidden">
      <Suspense fallback={null}>
        <ImmersiveRoom
          explore={mode === "explore" ? ex.view : null}
          situationId={pack.id}
          mode={mode}
          states={states}
          progress={done}
          onSelect={enter}
          speaking={speaking ? "npc" : null}
          reaction={reaction}
          card={card}
          cardFlipped={flipped}
          onCardTap={() => flipFn.current()}
          cheer={cheer}
          label={t("v2.room.label", { s: pack.title })}
        />
      </Suspense>

      {/* Barra de arriba */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-center gap-3 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        {mode === "overview" ? (
          <Link to="/situations" className="hud-chip pointer-events-auto grid h-11 w-11 shrink-0 place-items-center rounded-full" aria-label={t("v2.room.back")}>
            <ArrowLeft size={20} aria-hidden />
          </Link>
        ) : (
          <button type="button" onClick={() => setMode("overview")} className="hud-chip pointer-events-auto grid h-11 w-11 shrink-0 place-items-center rounded-full" aria-label={t("v2.stepBack")}>
            <ArrowLeft size={20} aria-hidden />
          </button>
        )}
        <div className="hud-chip pointer-events-auto min-w-0 flex-1 rounded-2xl px-3 py-1.5">
          <p className="truncate text-[11px] font-semibold text-paper-muted">
            {mode === "overview" ? t("v2.room.eyebrow", { l: pack.level }) : mode === "explore" ? pack.title : `${pack.title} · ${t("v2.stepOf", { i: ORDER.indexOf(mode) + 1 })}`}
          </p>
          <h1 className="truncate font-display text-base font-extrabold text-paper">{mode === "overview" ? pack.title : mode === "explore" ? t("v2.explore.title") : t(STEP_TITLE[mode])}</h1>
        </div>
        <span className="hud-chip pointer-events-auto flex shrink-0 items-center gap-0.5 rounded-full px-2.5 py-2" aria-label={t("v2.room.progress", { n: done })}>
          {[0, 1, 2].map((i) => (
            <Star key={i} size={14} className={i < stars ? "fill-gold-soft text-gold-soft" : "text-paper-faint"} aria-hidden />
          ))}
        </span>
      </header>

      {mode === "overview" && (
        <HudPanel label={t("v2.room.stepsLabel")}>
          <div className="mb-3 grid grid-cols-4 gap-2" role="tablist" aria-label={t("v2.room.stepsLabel")}>
            {ORDER.map((k, i) => {
              const S = STEP_ICON[k];
              const st = states[k];
              return (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={false}
                  onClick={() => enter(k)}
                  className="flex flex-col items-center gap-1 rounded-xl bg-ink-800/80 px-1 py-2 text-[11px] font-semibold text-paper-muted ring-1 ring-ink-600 transition hover:bg-ink-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral"
                >
                  <span
                    className={`grid h-7 w-7 place-items-center rounded-full ${
                      st === "done" ? "bg-mint text-ink-900" : k === "roleplay" ? "bg-gold-soft text-ink-900" : st === "next" ? "bg-coral text-ink-900" : "bg-ink-600"
                    }`}
                    aria-hidden
                  >
                    {st === "done" ? <Check size={15} strokeWidth={3} /> : i + 1}
                  </span>
                  <span className="flex items-center gap-1">
                    <S size={12} aria-hidden /> {t(STEP_TITLE[k])}
                  </span>
                </button>
              );
            })}
          </div>
          {done === 4 && <p className="mb-2 text-center font-display text-base font-bold text-mint">{t("v2.room.allDone")}</p>}
          <button type="button" onClick={() => enter(suggested)} disabled={!loaded} className="btn-coral w-full py-3.5 text-base">
            <SugIcon size={18} aria-hidden /> {t("v2.room.enter", { s: t(STEP_TITLE[suggested]) })}
          </button>
          <button
            type="button"
            onClick={() => {
              playSound("tap");
              ex.reset();
              setMode("explore");
            }}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-paper ring-1 ring-ink-600 transition hover:bg-ink-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral"
          >
            <ScanEye size={16} className="text-gold-soft" aria-hidden /> {t("v2.explore.open")} {steps.explore ? (
              <span className="inline-flex items-center gap-1 font-semibold text-mint">
                <Check size={14} aria-hidden /> {t("v2.explore.done_badge")}
              </span>
            ) : (
              <span className="font-normal text-paper-faint">· {t("v2.explore.openHint")}</span>
            )}
          </button>
          <p className="mt-2 text-center text-[11px] text-paper-faint">{t("v2.room.colorHint")}</p>
        </HudPanel>
      )}

      {mode === "explore" && <ExploreHud ex={ex} t={t} say={say} onSave={() => void saveObjects()} saving={exSaving} saved={exSaved} onExit={() => setMode("overview")} />}
      {mode === "phrases" && (
        <PhrasesHud
          pack={pack}
          t={t}
          say={say}
          lang={lang}
          saving={saving}
          saved={saved}
          onSave={saveWords}
          onCard={(c, f, fn) => {
            setCard(c);
            setFlipped(f);
            flipFn.current = fn;
          }}
        />
      )}
      {mode === "dialogue" && <TalkHud pack={pack} t={t} say={say} lang={prefs.voiceAccent || lang} onSpeaking={setSpeaking} onReact={react} doneAlready={stepDone(steps, "dialogue")} onDone={() => void record({ dialogue: true })} />}
      {mode === "quiz" && <QuizHud pack={pack} t={t} say={say} best={steps.quiz} onReact={react} onScore={(pct) => void record({ quiz: pct })} />}
      {mode === "roleplay" && <CallHud pack={pack} t={t} say={say} onSpeaking={setSpeaking} onReact={react} done={stepDone(steps, "roleplay")} onExit={() => setMode("overview")} />}
    </div>
  );
}
