import "@fontsource/unbounded/latin-600.css";
import "@fontsource/unbounded/latin-800.css";
import "@fontsource/figtree/latin-400.css";
import "@fontsource/figtree/latin-500.css";
import "@fontsource/figtree/latin-600.css";
import "@fontsource/figtree/latin-700.css";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { initMonitoring, Sentry } from "./lib/monitoring";
import "./i18n";
import { applyUiVersion } from "./lib/uiVersion";
import "./index.css";

initMonitoring();
applyUiVersion();

// El service worker atiende los push de recordatorio y los clicks en notificaciones.
// Solo en producción: en desarrollo vite-plugin-pwa no genera /sw.js.
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  // Si ya había una versión controlando la página y llega una nueva, recarga
  // una vez: así cada publicación se ve al abrir la app, no recién a la segunda.
  const hadController = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || reloaded) return;
    reloaded = true;
    window.location.reload();
  });

  navigator.serviceWorker.register("/sw.js").catch((err) => {
    console.warn("[SW] Registration failed:", err);
  });
}

// Después de una publicación, una pestaña abierta con la versión anterior pide
// pantallas (chunks) que ya no existen en el servidor. En vez de mostrar el error,
// se busca la versión nueva y se recarga una vez (como mucho cada 30 s, sin bucles).
if (import.meta.env.PROD) {
  window.addEventListener("vite:preloadError", (event) => {
    const last = Number(sessionStorage.getItem("chunk-reload-at") || 0);
    if (Date.now() - last < 30_000) return;
    event.preventDefault();
    sessionStorage.setItem("chunk-reload-at", String(Date.now()));
    const update = navigator.serviceWorker?.getRegistration().then((r) => r?.update()) ?? Promise.resolve();
    void update.catch(() => undefined).finally(() => window.location.reload());
  });
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Sentry.ErrorBoundary
        fallback={<div className="min-h-screen grid place-items-center p-6 text-center text-paper-muted">Algo salió mal. Recarga la página.</div>}
      >
        <AuthProvider>
          <App />
        </AuthProvider>
      </Sentry.ErrorBoundary>
    </BrowserRouter>
  </React.StrictMode>
);
