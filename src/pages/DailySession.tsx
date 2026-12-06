import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { Check, Phone, X, Home, Sparkles, Target, AudioLines } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabaseClient";
import { scopeByLanguage } from "../lib/language";
import { getTodayLesson, setLessonItem, type DailyLesson } from "../lib/dailyLesson";
import { lookupWord, dictLang } from "../lib/dictionary";
import { localDateISO } from "../lib/dates";
import { awardXp } from "../lib/xp";
import { maicaEmit } from "../lib/maicaBus";
import { useVoicePrefs } from "../lib/useVoicePrefs";
import { stopSpeech } from "../lib/speech";
import { buildSession, prepareSession, sessionRefKey, sessionXp, type Drill, type SessionPrep } from "../lib/voiceSession";
import ChoiceDrill from "../components/drills/ChoiceDrill";
import BuildDrill from "../components/drills/BuildDrill";
import SayDrill from "../components/drills/SayDrill";
import AnswerDrill from "../components/drills/AnswerDrill";
import FeedbackSheet from "../components/drills/FeedbackSheet";
import type { DrillFeedback } from "../components/drills/parts";
import Confetti, { haptic } from "../components/Confetti";
import Maica from "../components/Maica";
import { BrandDots } from "../components/Loader";
import { tFor } from "../i18n";

type Phase = "loading" | "error" | "empty" | "running" | "done";

/** Color del ladrillo de cada ejercicio terminado (bien = color de la puerta, mal = rosa). */
const BRICK_OK = ["bg-coral", "bg-gold-soft", "bg-mint", "bg-sky"];

/**
 * Sesión de voz del día (unos 5 minutos, sin escribir): escuchar y elegir, armar
 * la frase, decirla, un par de sonidos, usarla en una respuesta propia, habla
 * rápida y la palabra del día. Al terminar se tildan frase y palabra en Inicio.
 */
export default function DailySession() {
  return createPortal(<SessionView />, document.body);
}

function SessionView() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const prefs = useVoicePrefs();
  const lang: "en" | "ca" = profile?.learning_language === "ca" ? "ca" : "en";
  const t = tFor(lang) as unknown as (key: string, opts?: Record<string, unknown>) => string;
  const level = profile?.current_level ?? "A2";

  const [phase, setPhase] = useState<Phase>("loading");
  const [lesson, setLesson] = useState<DailyLesson | null>(null);
  const [drills, setDrills] = useState<Drill[]>([]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [feedback, setFeedback] = useState<DrillFeedback | null>(null);
  const [prep, setPrep] = useState<SessionPrep | null>(null);
  const [prepLoading, setPrepLoading] = useState(true);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [xp, setXp] = useState(0);
  const [minutes, setMinutes] = useState(1);
  const [saveError, setSaveError] = useState("");
  const [reload, setReload] = useState(0);
  const saved = useRef(false);
  const startedAt = useRef(Date.now());

  // Cargar la frase y la palabra de hoy y armar los ejercicios.
  useEffect(() => {
    if (!profile) return;
    let cancelled = false;
    (async () => {
      try {
        const today = await getTodayLesson(profile.id, lang);
        const chunk = today.chunk ?? null;
        if (!chunk?.english) {
          if (!cancelled) setPhase("empty");
          return;
        }
        const [{ data: others }, def] = await Promise.all([
          scopeByLanguage(supabase.from("chunks").select("spanish").neq("id", chunk.id), lang).limit(40),
          today.word ? lookupWord(today.word, dictLang(lang)).catch(() => null) : Promise.resolve(null),
        ]);
        if (cancelled) return;
        const list = buildSession({
          seed: `${profile.id}:${localDateISO()}`,
          lang,
          chunk: { english: chunk.english, spanish: chunk.spanish },
          distractors: ((others ?? []) as { spanish: string }[]).map((r) => r.spanish),
          word: today.word,
          wordGloss: def?.translation ?? "",
        });
        setLesson(today);
        setDrills(list);
        setIndex(0);
        setResults([]);
        setFeedback(null);
        saved.current = false;
        startedAt.current = Date.now();
        setPhase(list.length ? "running" : "empty");

        // La pregunta del coach se prepara mientras se hacen los primeros ejercicios.
        setPrepLoading(true);
        prepareSession({ lang, level, phrase: chunk.english, word: today.word })
          .then((p) => !cancelled && setPrep(p))
          .catch(() => !cancelled && setPrep(null))
          .finally(() => !cancelled && setPrepLoading(false));
      } catch {
        if (!cancelled) setPhase("error");
      }
    })();
    return () => {
      cancelled = true;
    };
    // Se arma una vez por persona e idioma (o al reintentar).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, lang, reload]);

  // Al salir, cortar cualquier lectura en curso.
  useEffect(() => () => stopSpeech(), []);

  // Escape: pedir confirmación para salir.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") requestClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function requestClose() {
    if (phase === "running" && (index > 0 || feedback)) setConfirmLeave(true);
    else navigate("/");
  }

  function report(correct: boolean, fb: DrillFeedback) {
    if (feedback) return;
    maicaEmit(correct ? "cheer" : "oops");
    setResults((r) => [...r, correct]);
    setFeedback(fb);
  }

  function next() {
    stopSpeech();
    setFeedback(null);
    if (index + 1 < drills.length) {
      setIndex(index + 1);
      return;
    }
    void finish();
  }

  async function finish() {
    setPhase("done");
    setMinutes(Math.max(1, Math.round((Date.now() - startedAt.current) / 60000)));
    if (!profile || !lesson || saved.current) return;
    saved.current = true;
    const correct = results.filter(Boolean).length;
    const amount = sessionXp(correct, drills.length);
    setXp(amount);
    haptic([20, 70, 30]);
    maicaEmit("celebrate");
    try {
      await setLessonItem(profile.id, lang, "chunk_done", true);
      if (lesson.word) await setLessonItem(profile.id, lang, "word_done", true);
      await awardXp(profile.id, { source: "daily_lesson", refKey: sessionRefKey(localDateISO()), amount, meta: { correct, total: drills.length } });
    } catch {
      saved.current = false;
      setSaveError(t("session.saveErr"));
    }
  }

  const drill = drills[index];
  const correctCount = results.filter(Boolean).length;
  const callPending = lesson ? !lesson.convo_done : true;

  const body = useMemo(() => {
    if (!drill || !profile) return null;
    const locked = feedback !== null;
    switch (drill.kind) {
      case "meaning":
        return (
          <ChoiceDrill
            title={t("session.meaningTitle")}
            sub={t("session.meaningSub")}
            audio={drill.audio}
            options={drill.options}
            answer={drill.answer}
            prefs={prefs}
            t={t}
            locked={locked}
            onReport={report}
          />
        );
      case "build":
        return <BuildDrill target={drill.target} tiles={drill.tiles} prefs={prefs} t={t} locked={locked} onReport={report} />;
      case "say":
        return (
          <SayDrill
            target={drill.target}
            soundsLike={prep?.soundsLike}
            lang={lang}
            variant={profile.english_variant ?? undefined}
            userId={profile.id}
            prefs={prefs}
            t={t}
            locked={locked}
            onReport={report}
          />
        );
      case "pair": {
        const audio = drill.play === "a" ? drill.pair.a : drill.pair.b;
        return (
          <ChoiceDrill
            title={t("session.pairTitle")}
            sub={t("session.pairSub")}
            audio={audio}
            options={[drill.pair.a, drill.pair.b]}
            answer={drill.play === "a" ? 0 : 1}
            big
            explain={
              <p className="text-sm">
                <strong>{drill.pair.a}</strong> {drill.pair.soundA} · <strong>{drill.pair.b}</strong> {drill.pair.soundB} — {drill.soundName}
              </p>
            }
            prefs={prefs}
            t={t}
            locked={locked}
            onReport={report}
          />
        );
      }
      case "connected":
        return (
          <ChoiceDrill
            title={t("session.connectedTitle")}
            sub={t("session.connectedSub")}
            audio={drill.audio}
            options={drill.options}
            answer={drill.answer}
            explain={
              <p className="text-sm">
                “{drill.audio}” · {drill.explanationEs}
              </p>
            }
            prefs={prefs}
            t={t}
            locked={locked}
            onReport={report}
          />
        );
      case "answer":
        return (
          <AnswerDrill
            target={drill.target}
            gloss={drill.gloss}
            about={drill.about}
            prompt={drill.about === "chunk" ? prep?.chunk ?? null : prep?.word ?? null}
            loadingPrompt={prepLoading}
            lang={lang}
            level={level}
            variant={profile.english_variant ?? undefined}
            prefs={prefs}
            t={t}
            locked={locked}
            onReport={report}
          />
        );
    }
    // report y t son estables a efectos de la UI; se re-crea al cambiar de ejercicio o de estado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drill, feedback, prep, prepLoading, profile, prefs, lang, level]);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-ink-900" role="dialog" aria-modal="true" aria-label={t("session.title")}>
      {/* ── Barra de arriba: cerrar y la torre de la sesión ── */}
      <header className="sticky top-0 z-10 bg-ink-900/95 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
        {phase !== "done" && <h1 className="sr-only">{t("session.title")}</h1>}
        <div className="mx-auto flex w-full max-w-xl items-center gap-3">
          <button
            type="button"
            onClick={requestClose}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-paper-muted transition hover:bg-ink-700 hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
            aria-label={t("session.close")}
          >
            <X size={22} aria-hidden />
          </button>
          {phase === "running" && (
            <>
              <ol className="flex flex-1 items-center gap-1.5" aria-label={t("session.progress", { n: index + 1, total: drills.length })}>
                {drills.map((_, i) => {
                  const r = results[i];
                  return (
                    <li
                      key={i}
                      className={`h-3 flex-1 rounded-[5px] transition-colors duration-300 ${
                        r === true ? `brick-set ${BRICK_OK[i % BRICK_OK.length]}` : r === false ? "brick-set bg-rose" : i === index ? "bg-ink-500" : "bg-ink-700"
                      }`}
                    />
                  );
                })}
              </ol>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-paper-muted">
                {index + 1}/{drills.length}
              </span>
            </>
          )}
        </div>
      </header>

      <main className={`mx-auto w-full max-w-xl flex-1 px-5 pt-4 ${feedback ? "pb-72" : "pb-12"}`}>
        {phase === "loading" && (
          <div className="flex flex-col items-center py-24 text-center" role="status">
            <Maica mood="thinking" size="lg" />
            <p className="mt-4 flex items-center gap-2 text-paper-muted">
              <BrandDots /> {t("session.loading")}
            </p>
          </div>
        )}

        {(phase === "error" || phase === "empty") && (
          <div className="flex flex-col items-center py-24 text-center">
            <Maica mood="sad" size="lg" />
            <p className="mt-4 font-semibold">{phase === "error" ? t("session.errLoad") : t("session.noChunk")}</p>
            <div className="mt-6 flex gap-3">
              {phase === "error" && (
                <button type="button" className="btn-coral" onClick={() => {
                    setPhase("loading");
                    setReload((r) => r + 1);
                  }}>
                  {t("session.retry")}
                </button>
              )}
              <Link to="/" className="btn-ghost">
                {t("session.backHome")}
              </Link>
            </div>
          </div>
        )}

        {phase === "running" && (
          <div key={index} className="drill-enter">
            {body}
          </div>
        )}

        {phase === "done" && (
          <DoneScreen
            t={t}
            correct={correctCount}
            total={drills.length}
            xp={xp}
            minutes={minutes}
            callPending={callPending}
            topic={lesson?.topic ?? null}
            saveError={saveError}
            onRetrySave={() => void finish()}
          />
        )}
      </main>

      {feedback && phase === "running" && <FeedbackSheet key={index} feedback={feedback} prefs={prefs} t={t} onContinue={next} />}

      {confirmLeave && (
        <div className="overlay-fade fixed inset-0 z-[120] flex items-end justify-center bg-ink-900/70 p-4 backdrop-blur-sm sm:items-center" role="alertdialog" aria-modal="true" aria-labelledby="leave-title">
          <div className="card w-full max-w-sm animate-pop-in p-6 text-center">
            <Maica mood="sad" size="md" className="mx-auto" />
            <h2 id="leave-title" className="mt-2 font-display text-xl font-extrabold">
              {t("session.leaveTitle")}
            </h2>
            <p className="mt-1 text-sm text-paper-muted">{t("session.leaveText")}</p>
            <div className="mt-5 flex flex-col gap-2">
              <button type="button" className="btn-coral" onClick={() => setConfirmLeave(false)} autoFocus>
                {t("session.stay")}
              </button>
              <button type="button" className="btn-ghost" onClick={() => navigate("/")}>
                {t("session.leave")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DoneScreen({
  t,
  correct,
  total,
  xp,
  minutes,
  callPending,
  topic,
  saveError,
  onRetrySave,
}: {
  t: (key: string, opts?: Record<string, unknown>) => string;
  correct: number;
  total: number;
  xp: number;
  minutes: number;
  callPending: boolean;
  topic: string | null;
  saveError: string;
  onRetrySave: () => void;
}) {
  return (
    <div className="relative flex flex-col items-center pt-6 text-center">
      <Confetti pieces={30} spread={180} />
      <Maica mood="celebrating" size="xl" />
      <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight">{t("session.doneTitle")}</h1>
      <p className="mt-1 text-paper-muted">{t("session.doneSub")}</p>

      <div className="stagger mt-6 grid w-full grid-cols-3 gap-3">
        <Stat icon={<Target size={18} className="text-mint" aria-hidden />} value={`${correct}/${total}`} label={t("session.statRight")} />
        <Stat icon={<AudioLines size={18} className="text-sky" aria-hidden />} value={String(minutes)} label={t("session.statMinutes")} />
        <Stat icon={<Sparkles size={18} className="text-gold" aria-hidden />} value={`+${xp}`} label="XP" />
      </div>

      {saveError && (
        <p className="mt-4 text-sm text-rose" role="alert">
          {saveError}{" "}
          <button type="button" className="underline" onClick={onRetrySave}>
            {t("session.retry")}
          </button>
        </p>
      )}

      <div className="mt-8 w-full space-y-3">
        {callPending ? (
          <>
            <Link to="/live" state={{ topic }} className="hero-block hero-coral block text-left">
              <span className="hero-eyebrow block">{t("session.nextCallEyebrow")}</span>
              <span className="flex items-center justify-between gap-3">
                <span className="font-display text-2xl font-extrabold leading-tight">{t("session.nextCall")}</span>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-ink-900 text-paper">
                  <Phone size={20} aria-hidden />
                </span>
              </span>
              <span className="mt-1 block text-sm font-medium opacity-80">{t("session.nextCallSub")}</span>
            </Link>
            <Link to="/" className="btn-ghost inline-flex w-full items-center justify-center gap-2">
              <Home size={16} aria-hidden /> {t("session.backHome")}
            </Link>
          </>
        ) : (
          <Link to="/" className="btn-coral inline-flex w-full items-center justify-center gap-2">
            <Check size={18} aria-hidden /> {t("session.backHome")}
          </Link>
        )}
      </div>
    </div>
  );
}

function Stat({ icon, value, label }: { icon: ReactNode; value: string; label: string }) {
  return (
    <div className="card p-3">
      <div className="mb-1 flex justify-center">{icon}</div>
      <p className="font-display text-xl font-extrabold tabular-nums">{value}</p>
      <p className="text-xs text-paper-muted">{label}</p>
    </div>
  );
}
