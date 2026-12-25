import { useEffect, useMemo, useRef, useState } from "react";
import { liveSupported } from "../../../lib/liveSession";
import { useNavigate } from "react-router-dom";
import { Check, Phone, PhoneOff, Play, RotateCcw, Volume2 } from "lucide-react";
import { QUIZ_PASS_PERCENT, buildQuiz, quizPercent, toScenario, type Situation } from "../../../lib/situations";
import { playSound } from "../../../lib/gameSound";
import { prefetchSpeech, stopSpeech } from "../../../lib/speech";
import { haptic } from "../../Confetti";
import JuiceZone from "../games/JuiceZone";
import ShadowingBlock from "../../ShadowingBlock";
import type { Card3DData } from "../world/ImmersiveRoom";
import type { NpcReaction } from "../world/Npc";

export type T = (k: string, o?: Record<string, unknown>) => string;
export type Say = (text: string, onEnd?: () => void, alt?: boolean) => void;

/** Panel inferior de cristal sobre la escena. */
export function HudPanel({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <section className="hud-panel pointer-events-auto absolute inset-x-0 bottom-0 z-20 mx-auto max-w-xl rounded-t-3xl p-4 pb-[max(1rem,env(safe-area-inset-bottom))]" aria-label={label}>
      {children}
    </section>
  );
}

/** Globo de lo que dice el personaje, arriba, apuntando hacia él. */
export function Bubble({ who, text, onListen, t }: { who: string; text: string; onListen?: () => void; t: T }) {
  return (
    <div className="hud-bubble pointer-events-auto absolute inset-x-4 top-20 z-20 mx-auto max-w-md animate-fade-up rounded-2xl p-4" aria-live="polite">
      <p className="mb-1 text-[11px] font-semibold text-paper-faint">{who}</p>
      <div className="flex items-start gap-2">
        <p className="flex-1 font-display text-lg font-bold leading-snug text-paper">{text}</p>
        {onListen && (
          <button type="button" onClick={onListen} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-700 text-coral" aria-label={t("sitdetail.listenAria", { s: text })}>
            <Volume2 size={16} aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}

function mix<X>(items: X[], seed: number): X[] {
  return items
    .map((v, i) => ({ v, k: ((i + 1) * 7919 + seed * 104729) % 997 }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.v);
}

// ── 1. Palabras: el mazo 3D ──────────────────────────────────────────────────

export function PhrasesHud({
  pack,
  t,
  say,
  lang,
  onCard,
  saving,
  saved,
  onSave,
}: {
  pack: Situation;
  t: T;
  say: Say;
  lang: string;
  onCard: (c: Card3DData | null, flipped: boolean, flip: () => void) => void;
  saving: boolean;
  saved: boolean;
  onSave: () => void;
}) {
  // Cada frase pasa dos veces: primero la ves y decís «la tengo»; recién cuando la
  // reconocés entre tres opciones (sin ayuda) cuenta como aprendida.
  const [queue, setQueue] = useState<{ i: number; check: boolean }[]>(() => pack.phrases.map((_, i) => ({ i, check: false })));
  const [mastered, setMastered] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [practise, setPractise] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);
  const [turn, setTurn] = useState(0);
  const total = pack.phrases.length;
  const known = mastered;
  const head = queue[0];
  const ph = head ? pack.phrases[head.i] : null;
  const checking = !!head?.check;
  const options = (() => {
    if (!head) return [] as { idx: number; text: string }[];
    const n = pack.phrases.length;
    const ids = [head.i];
    for (let j = 1; ids.length < Math.min(3, n) && j < n * 2; j++) {
      const c = (head.i + j * 2 + 1) % n;
      if (!ids.includes(c)) ids.push(c);
    }
    const rotated = ids.slice(1);
    rotated.splice(head.i % ids.length, 0, head.i);
    return rotated.map((idx) => ({ idx, text: pack.phrases[idx].en }));
  })();

  const flip = () => {
    if (flipped || !ph || checking) return;
    setFlipped(true);
    // Hablar es lo principal: al dar vuelta la tarjeta ya queda abierto «Listen & repeat».
    setPractise(true);
    say(ph.en);
  };

  useEffect(() => {
    onCard(ph ? { front: ph.es, frontTop: t("v2.deck.front"), back: ph.en, backTop: ph.es, id: turn } : null, flipped, flip);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ph, flipped, turn]);

  /** Pasa a la siguiente tarjeta. `ok`: en el repaso, acertó; en la primera vuelta, dijo «la tengo». */
  const advance = (ok: boolean) => {
    const cur = queue[0];
    setFlipped(false);
    setPractise(false);
    setPicked(null);
    setTurn((n) => n + 1);
    if (cur.check) {
      if (ok) {
        setQueue((q) => q.slice(1));
        setMastered((m) => m + 1);
        setResults((r) => [...r, true]);
        setCombo((c) => c + 1);
        playSound(queue.length === 1 ? "celebrate" : "correct");
      } else {
        setQueue((q) => [...q.slice(1), { i: cur.i, check: false }]);
        setCombo(0);
        playSound("tap");
      }
    } else if (ok) {
      // «La tengo»: se confirma más tarde, sin ayuda.
      setQueue((q) => {
        const rest = q.slice(1);
        rest.splice(Math.min(2, rest.length), 0, { i: cur.i, check: true });
        return rest;
      });
      playSound("tap");
    } else {
      setQueue((q) => [...q.slice(1), { i: cur.i, check: false }]);
      setCombo(0);
      playSound("tap");
    }
  };

  const choose = (idx: number) => {
    if (picked !== null || !ph) return;
    setPicked(idx);
    setFlipped(true);
    say(ph.en);
    playSound(idx === head.i ? "correct" : "tap");
  };

  return (
    <HudPanel label={t("sitdetail.learn")}>
      <JuiceZone results={results} combo={combo} className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="flex flex-1 gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={known} aria-label={t("v2.deck.progress", { n: known, total })}>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={`h-2 flex-1 rounded-sm ${i < known ? "bg-mint" : "bg-ink-600"}`} />
            ))}
          </div>
          <span className="text-xs font-semibold tabular-nums text-paper-muted">
            {known}/{total}
          </span>
        </div>
        {ph && checking ? (
          <>
            <p className="text-center text-xs font-semibold text-paper-muted">{t("v2.deck.check")}</p>
            <div className="grid gap-2">
              {options.map((o) => {
                const isRight = o.idx === head.i;
                const state = picked === null ? "" : isRight ? "ring-2 ring-mint" : picked === o.idx ? "ring-2 ring-coral" : "opacity-50";
                return (
                  <button key={o.idx} type="button" disabled={picked !== null} onClick={() => choose(o.idx)} className={`btn-ghost justify-start py-3 text-left ${state}`}>
                    {o.text}
                  </button>
                );
              })}
            </div>
            {picked !== null && (
              <button type="button" className="btn-coral w-full py-3.5 text-base" onClick={() => advance(picked === head.i)}>
                {t("v2.deck.next")}
              </button>
            )}
          </>
        ) : ph ? (
          flipped ? (
            <>
              {practise && <ShadowingBlock text={ph.en} lang={lang} label={t("sitdetail.listenRepeat")} />}
              <div className="flex gap-2">
                <button type="button" className="btn-ghost" onClick={() => say(ph.en)} aria-label={t("sitdetail.listenAria", { s: ph.en })}>
                  <Volume2 size={18} aria-hidden />
                </button>
                <button type="button" className="btn-ghost flex-1" onClick={() => setPractise((v) => !v)} aria-expanded={practise}>
                  {t("sitdetail.sayIt")}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" className="btn-ghost py-3.5" onClick={() => advance(false)}>
                  <RotateCcw size={16} aria-hidden /> {t("v2.deck.again")}
                </button>
                <button type="button" className="btn-mint py-3.5" onClick={() => advance(true)}>
                  <Check size={18} aria-hidden /> {t("v2.deck.got")}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-center text-xs font-semibold text-paper-muted">{t("v2.deck.flip")}</p>
              <button type="button" className="btn-coral w-full py-3.5 text-base" onClick={flip} aria-label={t("v2.deck.flipAria", { s: ph.es })}>
                {t("v2.deck.show")}
              </button>
            </>
          )
        ) : (
          <div className="text-center">
            <p className="font-display text-xl font-extrabold text-mint">{t("v2.deck.doneTitle")}</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-paper-muted">{t("v2.deck.doneBody", { p: pack.phrases.length, w: pack.words.length })}</p>
            <div className="mt-3 flex max-h-24 flex-wrap justify-center gap-1.5 overflow-y-auto">
              {pack.words.map((w) => (
                <button key={w.en} type="button" onClick={() => say(w.en)} className="rounded-full bg-ink-700 px-2.5 py-1 text-xs" aria-label={t("sitdetail.listenAria", { s: w.en })}>
                  <span className="font-semibold">{w.en}</span> <span className="text-paper-muted">· {w.es}</span>
                </button>
              ))}
            </div>
            <button type="button" className="btn-coral mt-3 w-full py-3.5 text-base" onClick={onSave} disabled={saving || saved}>
              {saving ? t("sitdetail.saving") : saved ? t("v2.deck.saved") : t("sitdetail.addReview")}
            </button>
          </div>
        )}
      </JuiceZone>
    </HudPanel>
  );
}

// ── 2. Escuchar: la conversación en primera persona ────────────────────────────

export function TalkHud({
  pack,
  t,
  say,
  lang,
  onSpeaking,
  onReact,
  onDone,
  doneAlready,
}: {
  pack: Situation;
  t: T;
  say: Say;
  lang: string;
  onSpeaking: (on: boolean) => void;
  onReact: (r: NpcReaction["kind"]) => void;
  onDone: () => void;
  doneAlready: boolean;
}) {
  const lines = pack.dialogue.lines;
  const mine = useMemo(() => lines.filter((l) => l.who === "you").map((l) => l.en), [lines]);
  const [started, setStarted] = useState(false);
  const [shown, setShown] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [wrong, setWrong] = useState<string[]>([]);
  const [results, setResults] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);
  const token = useRef(0);
  const marked = useRef(doneAlready);
  const finished = started && shown >= lines.length;
  const lastOther = [...lines.slice(0, shown)].reverse().find((l) => l.who === "other");
  const lastMine = shown > 0 && lines[shown - 1].who === "you" ? lines[shown - 1] : null;

  const playLine = (i: number) => {
    const my = ++token.current;
    const line = lines[i];
    if (line.who === "other") onSpeaking(true);
    const next = () => {
      if (token.current !== my) return;
      token.current++;
      onSpeaking(false);
      window.setTimeout(() => reveal(i + 1), 120);
    };
    // Mientras suena esta línea se baja la siguiente: así no hay silencios entre una y otra.
    for (const n of lines.slice(i + 1, i + 3)) prefetchSpeech(n.en, lang, n.who === "other");
    say(line.en, next, line.who === "other");
    // Respaldo por si el audio nunca avisa que terminó. Holgado: cortar una frase a medias suena peor.
    window.setTimeout(next, 5000 + line.en.split(" ").length * 650);
  };

  const reveal = (i: number) => {
    if (i >= lines.length) {
      setShown(lines.length);
      setWaiting(false);
      return;
    }
    if (lines[i].who === "you" && mine.length > 1) {
      setShown(i);
      setWaiting(true);
      setWrong([]);
      return;
    }
    setShown(i + 1);
    playLine(i);
  };

  const start = () => {
    stopSpeech();
    token.current++;
    playSound("tap");
    onReact("wave");
    setStarted(true);
    setShown(0);
    setWaiting(false);
    setResults([]);
    setCombo(0);
    // En iPhone la voz solo arranca dentro de un toque: la primera línea sale ya.
    reveal(0);
  };

  const choose = (text: string) => {
    const line = lines[shown];
    if (!waiting || !line) return;
    if (text === line.en) {
      setWaiting(false);
      setResults((r) => [...r, true]);
      setCombo((c) => c + 1);
      onReact("yes");
      setShown(shown + 1);
      playLine(shown);
    } else {
      setWrong((w) => [...w, text]);
      setResults((r) => [...r, false]);
      setCombo(0);
      onReact("no");
      playSound("wrong");
    }
  };

  useEffect(() => {
    if (finished && !marked.current) {
      marked.current = true;
      playSound("celebrate");
      onDone();
    }
  }, [finished, onDone]);

  useEffect(
    () => () => {
      token.current++;
      stopSpeech();
      onSpeaking(false);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const choices = waiting ? mix([lines[shown].en, ...mine.filter((m) => m !== lines[shown].en).slice(0, 2)], shown) : [];

  return (
    <>
      {lastOther && started && <Bubble who={pack.dialogue.otherRole} text={lastOther.en} onListen={() => say(lastOther.en, undefined, true)} t={t} />}
      <HudPanel label={t("sitdetail.listen")}>
        <JuiceZone results={results} combo={combo} className="space-y-3">
          {!started ? (
            <>
              <p className="text-sm text-paper-muted">{t("v2.listen.intro", { r: pack.dialogue.otherRole.toLowerCase() })}</p>
              <button type="button" onClick={start} className="btn-coral w-full py-3.5 text-base">
                <Play size={18} aria-hidden /> {t("v2.listen.start")}
              </button>
            </>
          ) : waiting ? (
            <>
              <p className="text-xs font-semibold text-paper-muted">{t("v2.listen.yourTurn")}</p>
              {choices.map((c) => {
                const bad = wrong.includes(c);
                return (
                  <div key={c} className="flex items-stretch gap-2">
                    <button
                      type="button"
                      onClick={() => say(c)}
                      className="grid w-11 shrink-0 place-items-center rounded-xl border border-ink-600 bg-ink-800 text-coral transition hover:border-coral focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral"
                      aria-label={t("sitdetail.listenAria", { s: c })}
                    >
                      <Volume2 size={18} aria-hidden />
                    </button>
                    <button
                      type="button"
                      onClick={() => choose(c)}
                      disabled={bad}
                      className={`flex-1 rounded-xl border p-3 text-left text-sm font-medium transition ${
                        bad ? "border-rose/50 bg-rose/5 text-paper-faint line-through" : "border-ink-600 bg-ink-800 hover:border-coral"
                      }`}
                    >
                      {c}
                    </button>
                  </div>
                );
              })}
              <p className="text-center text-[11px] text-paper-faint">{t("v2.listen.tapToHear")}</p>
            </>
          ) : finished ? (
            <div className="text-center">
              <p className="font-display text-xl font-extrabold text-mint">{t("v2.listen.doneTitle")}</p>
              <p className="mt-1 text-sm text-paper-muted">{t("v2.listen.doneBody")}</p>
              <button type="button" onClick={start} className="btn-ghost mt-3 w-full">
                <RotateCcw size={16} aria-hidden /> {t("v2.listen.replay")}
              </button>
            </div>
          ) : (
            <div className="rounded-xl bg-coral px-4 py-3 text-ink-900" aria-live="polite">
              <p className="text-[11px] font-semibold opacity-75">{t("sitdetail.you")}</p>
              <p className="font-semibold">{lastMine ? lastMine.en : "…"}</p>
            </div>
          )}
        </JuiceZone>
      </HudPanel>
    </>
  );
}

// ── 3. Comprobar: el empleado te plantea cada situación ─────────────────────────

export function QuizHud({
  pack,
  t,
  say,
  best,
  onReact,
  onScore,
}: {
  pack: Situation;
  t: T;
  say: Say;
  best: number | undefined;
  onReact: (r: NpcReaction["kind"]) => void;
  onScore: (pct: number) => void;
}) {
  const [round, setRound] = useState(0);
  const quiz = useMemo(() => buildQuiz(pack.quiz), [pack, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);
  const [results, setResults] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);
  const item = quiz[i];

  const choose = (idx: number) => {
    if (picked !== null) return;
    setPicked(idx);
    const ok = idx === item.correctIndex;
    if (ok) setCorrect((c) => c + 1);
    setResults((r) => [...r, ok]);
    setCombo((c) => (ok ? c + 1 : 0));
    onReact(ok ? "yes" : "no");
    playSound(ok ? "correct" : "wrong");
    say(item.options[item.correctIndex]);
  };
  const next = () => {
    if (i + 1 < quiz.length) {
      setI(i + 1);
      setPicked(null);
      return;
    }
    const pct = quizPercent(correct, quiz.length);
    setFinished(true);
    if (pct >= QUIZ_PASS_PERCENT) {
      playSound("celebrate");
      onReact("wave");
    }
    onScore(pct);
  };
  const retry = () => {
    setRound((r) => r + 1);
    setI(0);
    setPicked(null);
    setCorrect(0);
    setFinished(false);
    setResults([]);
    setCombo(0);
  };

  if (finished) {
    const pct = quizPercent(correct, quiz.length);
    const pass = pct >= QUIZ_PASS_PERCENT;
    return (
      <HudPanel label={t("sitdetail.quiz")}>
        <div className="text-center">
          <p className={`font-display text-4xl font-extrabold ${pass ? "text-mint" : "text-gold"}`}>{pct}%</p>
          <p className="mt-1 text-sm text-paper-muted">{pass ? t("sitdetail.quizPass") : t("sitdetail.quizFail", { p: QUIZ_PASS_PERCENT })}</p>
          <button type="button" className="btn-ghost mt-3 w-full" onClick={retry}>
            <RotateCcw size={16} aria-hidden /> {pass ? t("sitdetail.playAgain") : t("sitdetail.tryAgain")}
          </button>
        </div>
      </HudPanel>
    );
  }

  return (
    <>
      <div className="hud-bubble pointer-events-auto absolute inset-x-4 top-20 z-20 mx-auto max-w-md animate-fade-up rounded-2xl p-4" key={i}>
        <p className="mb-1 flex justify-between text-[11px] font-semibold text-paper-faint">
          <span>{t("sitdetail.questionOf", { i: i + 1, n: quiz.length })}</span>
          {best !== undefined && <span>{t("sitdetail.best", { n: best })}</span>}
        </p>
        <p className="font-display text-lg font-bold leading-snug text-paper">{item.q}</p>
        <p className="mt-1 text-xs text-paper-muted">{t("v2.quizHud.ask")}</p>
      </div>
      <HudPanel label={t("sitdetail.quiz")}>
        <JuiceZone results={results} combo={combo} className="space-y-2">
          {item.options.map((o, idx) => {
            const right = idx === item.correctIndex;
            const st =
              picked === null ? "border-ink-600 bg-ink-800 hover:border-coral" : right ? "border-mint bg-mint/15" : idx === picked ? "border-rose bg-rose/10" : "border-ink-600 bg-ink-800 opacity-50";
            return (
              <div key={o} className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => say(o)}
                  className="grid w-11 shrink-0 place-items-center rounded-xl border border-ink-600 bg-ink-800 text-coral transition hover:border-coral focus-visible:outline focus-visible:outline-2 focus-visible:outline-coral"
                  aria-label={t("sitdetail.listenAria", { s: o })}
                >
                  <Volume2 size={18} aria-hidden />
                </button>
                <button type="button" onClick={() => choose(idx)} disabled={picked !== null} className={`flex-1 rounded-xl border p-3 text-left text-sm font-medium transition ${st}`}>
                  {o}
                </button>
              </div>
            );
          })}
          {picked !== null && (
            <button type="button" className="btn-coral w-full py-3" onClick={next}>
              {i + 1 < quiz.length ? t("sitdetail.next") : t("sitdetail.seeResult")}
            </button>
          )}
        </JuiceZone>
      </HudPanel>
    </>
  );
}

// ── 4. La llamada del jefe, en primera persona ─────────────────────────────────

export function CallHud({ pack, t, say, onSpeaking, onReact, done, onExit }: { pack: Situation; t: T; say: Say; onSpeaking: (on: boolean) => void; onReact: (r: NpcReaction["kind"]) => void; done: boolean; onExit: () => void }) {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<"ringing" | "talking" | "ready">("ringing");
  const [rings, setRings] = useState(0);

  useEffect(() => {
    if (phase !== "ringing" || rings >= 3) return;
    const id = window.setTimeout(
      () => {
        playSound("ring");
        haptic([200, 120, 200]);
        onReact("wave");
        setRings((r) => r + 1);
      },
      rings === 0 ? 600 : 2600
    );
    return () => window.clearTimeout(id);
  }, [rings, phase, onReact]);

  const answer = () => {
    playSound("tap");
    setPhase("talking");
    onSpeaking(true);
    const end = () => {
      onSpeaking(false);
      setPhase("ready");
    };
    say(pack.roleplay.opening, end, true);
    window.setTimeout(end, 1600 + pack.roleplay.opening.split(" ").length * 420);
  };
  const go = () => navigate(liveSupported() ? "/live" : "/conversation", { state: { scenario: toScenario(pack), packId: pack.id } });

  return (
    <>
      {phase !== "ringing" && <Bubble who={pack.dialogue.otherRole} text={pack.roleplay.opening} onListen={() => say(pack.roleplay.opening, undefined, true)} t={t} />}
      <HudPanel label={t("sitdetail.speak")}>
        {phase === "ringing" ? (
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-paper-muted">{done ? t("v2.call.again") : t("v2.call.incoming")}</p>
            <p className="mt-1 font-display text-2xl font-extrabold">{pack.dialogue.otherRole}</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-paper-muted">{pack.roleplay.description}</p>
            <div className="mt-4 flex items-start justify-center gap-14">
              <button type="button" onClick={onExit} className="grid h-16 w-16 place-items-center rounded-full bg-rose text-white transition active:scale-95" aria-label={t("v2.call.decline")}>
                <PhoneOff size={26} aria-hidden />
              </button>
              <button type="button" onClick={answer} className="call-accept grid h-16 w-16 place-items-center rounded-full bg-mint text-ink-900 transition active:scale-95" aria-label={t("v2.call.accept")}>
                <Phone size={26} aria-hidden />
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-paper-muted">{t("v2.call.note")}</p>
            <button type="button" onClick={go} disabled={phase === "talking"} className="btn-coral w-full py-3.5 text-base">
              {t("v2.call.reply")}
            </button>
          </div>
        )}
      </HudPanel>
    </>
  );
}
