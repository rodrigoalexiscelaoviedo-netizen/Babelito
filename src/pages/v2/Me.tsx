import { lazy, Suspense, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { canWebGL } from "../../components/v2/world/useWorldTheme";
import { maicaEmit } from "../../lib/maicaBus";
import { tFor } from "../../i18n";

const MeScene = lazy(() => import("../../components/v2/world/WorldScenes").then((m) => ({ default: m.MeScene })));
const Hub = lazy(() => import("../Hub"));

/** "Me" en la versión nueva: el rincón de Maica con tu nivel y, debajo, lo de siempre. */
export default function Me() {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  const [webgl] = useState(canWebGL);
  const level = profile?.current_level ?? "A1";
  return (
    <>
      {webgl && (
        <section className="world-sky -mx-4 mb-4 overflow-hidden sm:mx-auto sm:max-w-xl sm:rounded-3xl">
          <Suspense fallback={<div style={{ height: 240 }} />}>
            <MeScene level={level} height={240} label={t("v2.meSceneLabel", { level })} onMaicaTap={() => maicaEmit("cheer")} />
          </Suspense>
        </section>
      )}
      <Hub id="me" />
    </>
  );
}
