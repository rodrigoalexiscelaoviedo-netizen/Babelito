import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import Nav from "./Nav";
import MaicaBuddy from "./MaicaBuddy";
import GameFeedback from "./GameFeedback";
import { useUiVersion } from "../lib/uiVersion";

export default function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const ui = useUiVersion();

  return (
    <div className="min-h-screen isolate">
      {/* Halos de marca detrás del contenido (decorativo) */}
      <div className="ambient" aria-hidden="true" />
      <Nav />
      <main className="md:pl-60">
        {/* key por ruta: al cambiar de pantalla, sus bloques entran escalonados (ver .route-enter) */}
        <div key={pathname} className="route-enter mx-auto max-w-5xl px-4 py-6 pb-36 md:py-10 md:pb-10">
          {children}
        </div>
      </main>
      <MaicaBuddy />
      <GameFeedback enabled={ui === "v2"} />
    </div>
  );
}
