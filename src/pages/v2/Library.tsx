import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { hubById, visibleItems, type HubId } from "../../lib/hubs";
import { HUB_ICONS } from "../../components/hubIcons";
import { countDue } from "../../lib/srs";
import { tFor } from "../../i18n";
import { canWebGL } from "../../components/v2/world/useWorldTheme";

const LibraryScene = lazy(() => import("../../components/v2/world/WorldScenes").then((m) => ({ default: m.LibraryScene })));

/**
 * Biblioteca de la versión nueva: todo lo que no es el camino del día, para
 * explorar libremente. Junta "Learn" (leer y escuchar) y "Remember" (guardar y repasar).
 */
export default function Library() {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const language = profile?.learning_language || "en";
  const ca = language === "ca";
  const [due, setDue] = useState(0);
  const [webgl] = useState(canWebGL);

  useEffect(() => {
    if (profile) void countDue(profile.id, language).then(setDue).catch(() => 0);
  }, [profile, language]);

  const shelf = (id: HubId, title: string, tone: string) => {
    const items = visibleItems(hubById(id), language);
    return (
      <section className="mb-8" aria-labelledby={`shelf-${id}`}>
        <h2 id={`shelf-${id}`} className="mb-3 font-display text-lg font-bold">{title}</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((item) => {
            const Icon = HUB_ICONS[item.icon];
            const badge = item.to === "/review" && due > 0 ? due : 0;
            return (
              <li key={item.to}>
                <Link to={item.to} className="card card-interactive relative flex h-full flex-col gap-3 p-4">
                  <span className={`grid h-10 w-10 place-items-center rounded-lg ${tone}`}>{Icon && <Icon size={20} aria-hidden />}</span>
                  <span className="font-semibold leading-tight">{item.text.title}</span>
                  {badge > 0 && (
                    <span className="absolute right-3 top-3 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-bold text-ongold" aria-label={t("v2.dueCount", { n: badge })}>
                      {badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  return (
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow mb-1">{t("v2.libraryEyebrow")}</p>
      <h1 className="page-title mb-4">{t("v2.libraryTitle")}</h1>
      {webgl && (
        <section className="world-sky -mx-4 mb-6 overflow-hidden sm:mx-0 sm:rounded-3xl">
          <Suspense fallback={<div style={{ height: 240 }} />}>
            <LibraryScene height={240} label={t("v2.librarySceneLabel")} />
          </Suspense>
        </section>
      )}
      {shelf("learn", hubById("learn")[ca ? "ca" : "en"].title, "bg-sky/15 text-sky")}
      {shelf("remember", hubById("remember")[ca ? "ca" : "en"].title, "bg-mint/15 text-mint")}
    </div>
  );
}
