import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { PawPrint, X } from "lucide-react";
import Maica, { type MaicaMood } from "./Maica";
import { useMaicaEvents, type MaicaEvent } from "../lib/maicaBus";
import { useAuth } from "../context/AuthContext";
import { tFor } from "../i18n";

const HIDDEN_KEY = "babelito:maica-buddy:hidden";

function readHidden(): boolean {
  try {
    return window.localStorage.getItem(HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}
function writeHidden(v: boolean) {
  try {
    window.localStorage.setItem(HIDDEN_KEY, v ? "1" : "0");
  } catch {
    /* sin almacenamiento: vale solo para esta visita */
  }
}

const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)] ?? "";

/**
 * Maica compañera: asomada en la esquina de abajo de cada pantalla (menos Inicio,
 * que ya la tiene grande). Comenta lo que pasa (aciertos, errores, logros) con un
 * globo, y al tocarla te da un consejo. Se puede guardar: queda una patita para
 * volver a llamarla.
 */
export default function MaicaBuddy() {
  const { profile } = useAuth();
  const { pathname } = useLocation();
  const t = tFor(profile?.learning_language);
  const [hidden, setHidden] = useState(readHidden);
  const [bubble, setBubble] = useState<string | null>(null);
  const [mood, setMood] = useState<MaicaMood>("happy");
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSpoke = useRef(0);
  // Mientras se hace scroll se esconde: así nunca tapa lo que vas a tocar.
  const [scrolling, setScrolling] = useState(false);
  const small = typeof window !== "undefined" && window.matchMedia?.("(max-width: 767px)").matches;

  const onHome = pathname === "/";
  // Pantallas donde se escribe o se habla con el coach: ahí no tapa nada.
  const busy = /^\/(conversation|roleplay|live|today|correct|dictation|lens)(\/|$)/.test(pathname) || /^\/(situations|play)\/.+/.test(pathname);
  const active = !hidden && !onHome && !busy;

  function say(text: string, ms = 3600) {
    if (!text) return;
    if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    setBubble(text);
    lastSpoke.current = Date.now();
    bubbleTimer.current = setTimeout(() => setBubble(null), ms);
  }
  useEffect(() => () => {
    if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      setScrolling(true);
      clearTimeout(timer);
      timer = setTimeout(() => setScrolling(false), 900);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      clearTimeout(timer);
    };
  }, []);

  // Al cambiar de pantalla el globo viejo se va.
  useEffect(() => setBubble(null), [pathname]);

  const lines = (key: string) => t(`maica.${key}`, { returnObjects: true }) as unknown as string[];

  useMaicaEvents(
    (s) => {
      const moods: Record<MaicaEvent, MaicaMood> = { cheer: "happy", celebrate: "celebrating", oops: "sad", love: "love", think: "thinking" };
      setMood(moods[s.event]);
      setTimeout(() => setMood("happy"), 2400);
      // No habla en cada acierto: así no cansa. Los logros y los errores, siempre.
      const quiet = s.event === "cheer" && Date.now() - lastSpoke.current < 12000;
      if (s.say) say(s.say);
      else if (!quiet && s.event !== "think" && s.event !== "love") say(pick(lines(s.event)));
    },
    active
  );

  if (onHome || busy) return null;

  if (hidden) {
    return (
      <button
        type="button"
        onClick={() => {
          setHidden(false);
          writeHidden(false);
        }}
        className="fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] right-0 z-30 grid h-10 w-8 place-items-center rounded-l-xl bg-ink-700 text-paper-muted shadow-[var(--card-shadow)] transition-colors hover:text-coral md:bottom-4"
        aria-label={t("maica.callBack")}
        title={t("maica.callBack")}
      >
        <PawPrint size={16} aria-hidden />
      </button>
    );
  }

  return (
    <div
      className={`pointer-events-none fixed bottom-[calc(3.5rem+env(safe-area-inset-bottom))] right-2 z-30 flex items-end gap-1 transition-[opacity,transform] duration-300 ease-out-expo md:bottom-0 md:right-6 ${
        scrolling && !bubble ? "translate-y-6 opacity-0" : ""
      }`}
    >
      {bubble && (
        <div className="maica-bubble pointer-events-auto relative mb-16 max-w-[14rem] rounded-2xl rounded-br-sm bg-ink-700 px-3.5 py-2.5 text-sm font-medium shadow-[var(--card-shadow)] ring-1 ring-ink-600" role="status">
          {bubble}
          <button
            type="button"
            onClick={() => {
              setHidden(true);
              writeHidden(true);
            }}
            className="mt-1 flex items-center gap-1 text-[11px] text-paper-faint hover:text-paper"
          >
            <X size={11} aria-hidden /> {t("maica.hide")}
          </button>
        </div>
      )}
      <div
        className={`maica-buddy ${scrolling && !bubble ? "" : "pointer-events-auto"}`}
        onPointerUp={() => {
          if (Date.now() - lastSpoke.current > 600) say(pick(lines("tips")), 5200);
        }}
      >
        <Maica mood={mood} pose="peek" size={small ? 84 : 112} interactive listen={false} label={t("maica.label")} />
      </div>
    </div>
  );
}
