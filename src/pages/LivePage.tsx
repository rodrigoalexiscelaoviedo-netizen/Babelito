import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import LiveCall from "../components/LiveCall";
import Loader from "../components/Loader";
import { geminiToolsAvailable } from "../lib/geminiTools";
import { liveSupported } from "../lib/liveSession";
import { tFor } from "../i18n";

/** Página de "IA Live": abre directamente el selector de llamada (charla, situación o sorpresa). */
export default function LivePage() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  // Desde Inicio llega el tema del día para la llamada.
  const routeState = useLocation().state as { topic?: string; packId?: string; scenario?: unknown } | null;
  const topic = routeState?.topic ?? null;
  // Desde una situación: la llamada es el roleplay de esa situación.
  const packId = routeState?.packId ?? null;
  const lang: "en" | "ca" = profile?.learning_language === "ca" ? "ca" : "en";
  const t = tFor(lang);
  // Si el navegador no soporta Live, se sabe al iniciar: no hace falta esperar al servidor.
  const [ready, setReady] = useState<boolean | null>(() => (liveSupported() ? null : false));

  useEffect(() => {
    if (!profile || ready !== null) return;
    let cancelled = false;
    void geminiToolsAvailable().then((ok) => {
      if (!cancelled) setReady(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [profile, ready]);

  if (!profile) return null;
  if (ready === null) return <Loader />;

  if (!ready) {
    return (
      <div className="mx-auto max-w-md py-16 text-center animate-fade-up">
        <p className="eyebrow mb-2">{t("live.beta")}</p>
        <h1 className="page-title mb-3">{t("live.notAvailTitle")}</h1>
        <p className="text-paper-muted">{t("live.notAvailText")}</p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Link to="/conversation" state={routeState?.scenario ? routeState : undefined} className="btn-coral">{t("live.chatInstead")}</Link>
          <button onClick={() => navigate("/speak")} className="btn-ghost">{t("live.backSpeak")}</button>
        </div>
      </div>
    );
  }

  return (
    <LiveCall
      userId={profile.id}
      level={profile.current_level ?? "A2"}
      name={profile.name ?? ""}
      topic={topic}
      onClose={() => navigate(packId ? `/situations/${packId}` : "/speak")}
      lang={lang}
      packId={packId}
    />
  );
}
