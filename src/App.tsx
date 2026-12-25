import { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./components/Layout";
import Loader from "./components/Loader";
import { useLocation, useParams } from "react-router-dom";
import { useUiVersion } from "./lib/uiVersion";

const Login = lazy(() => import("./pages/Login"));
const Onboarding = lazy(() => import("./pages/Onboarding"));
const Diagnostic = lazy(() => import("./pages/Diagnostic"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Conversation = lazy(() => import("./pages/Conversation"));
const LivePage = lazy(() => import("./pages/LivePage"));
const DailySession = lazy(() => import("./pages/DailySession"));
const Chunks = lazy(() => import("./pages/Chunks"));
const Correction = lazy(() => import("./pages/Correction"));
const Roleplay = lazy(() => import("./pages/Roleplay"));
const News = lazy(() => import("./pages/News"));
const Reading = lazy(() => import("./pages/Reading"));
const Stories = lazy(() => import("./pages/Stories"));
const Sounds = lazy(() => import("./pages/Sounds"));
const Review = lazy(() => import("./pages/Review"));
const Listening = lazy(() => import("./pages/Listening"));
const Progress = lazy(() => import("./pages/Progress"));
const Words = lazy(() => import("./pages/Words"));
const Hub = lazy(() => import("./pages/Hub"));
const Lens = lazy(() => import("./pages/Lens"));
const Grammar = lazy(() => import("./pages/Grammar"));
const GrammarLesson = lazy(() => import("./pages/GrammarLesson"));
const Mistakes = lazy(() => import("./pages/Mistakes"));
const Dictation = lazy(() => import("./pages/Dictation"));
const Situations = lazy(() => import("./pages/Situations"));
const SituationDetail = lazy(() => import("./pages/SituationDetail"));
const Profile   = lazy(() => import("./pages/Profile"));
// Versión nueva (la Torre), detrás del interruptor de Perfil. Ver docs/DISENO-v2-torre.md.
const TowerHome = lazy(() => import("./pages/v2/TowerHome"));
const ProgressLite = lazy(() => import("./pages/v2/ProgressLite"));
const PathPage = lazy(() => import("./pages/v2/Path"));
const Play = lazy(() => import("./pages/v2/Play"));
const Library = lazy(() => import("./pages/v2/Library"));
const Room = lazy(() => import("./pages/v2/Room"));
const MeV2 = lazy(() => import("./pages/v2/Me"));
const GAMES = {
  builder: lazy(() => import("./pages/v2/games/Builder")),
  speed: lazy(() => import("./pages/v2/games/Speed")),
  pairs: lazy(() => import("./pages/v2/games/Pairs")),
  detective: lazy(() => import("./pages/v2/games/Detective")),
};

/** Situaciones: en la versión nueva, el camino de la torre por pisos. */
function SituationsRoute() {
  return useUiVersion() === "v2" ? <PathPage /> : <Situations />;
}

/** Una situación: en la versión nueva, la habitación 3D; con ?step=, el paso. */
function SituationDetailRoute() {
  const v = useUiVersion();
  const { search } = useLocation();
  return v === "v2" && !search.includes("step=") ? <Room /> : <SituationDetail />;
}

/** Me: en la versión nueva, con el rincón de Maica arriba. */
function MeRoute() {
  return useUiVersion() === "v2" ? <MeV2 /> : <Hub id="me" />;
}

/** Un juego por nombre; si no existe, vuelve a la lista. */
function GameRoute() {
  const { game } = useParams();
  const Game = GAMES[game as keyof typeof GAMES];
  return Game ? <Game key={game} /> : <Navigate to="/play" replace />;
}

/** Inicio según la versión elegida. */
function HomeRoute() {
  return useUiVersion() === "v2" ? <TowerHome /> : <Dashboard />;
}

/** Progreso: en la versión nueva, corto; el detalle completo con ?detail=1. */
function ProgressRoute() {
  const v = useUiVersion();
  const { search } = useLocation();
  return v === "v2" && !search.includes("detail=1") ? <ProgressLite /> : <Progress />;
}
const NotFound = lazy(() => import("./pages/NotFound"));
// Solo en desarrollo: en producción Vite elimina este import y la ruta.
const DevGallery = import.meta.env.DEV ? lazy(() => import("./pages/DevGallery")) : null;
const DevRoom = import.meta.env.DEV ? lazy(() => import("./pages/DevRoom")) : null;

function Shell({ children }: { children: JSX.Element }) {
  return (
    <ProtectedRoute>
      <Layout>{children}</Layout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/onboarding"
          element={
            <ProtectedRoute allowIncomplete>
              <Onboarding />
            </ProtectedRoute>
          }
        />
        <Route
          path="/diagnostic"
          element={
            <ProtectedRoute allowIncomplete>
              <Diagnostic />
            </ProtectedRoute>
          }
        />

        <Route path="/" element={<Shell><HomeRoute /></Shell>} />
        <Route path="/conversation" element={<Shell><Conversation /></Shell>} />
        <Route path="/live" element={<Shell><LivePage /></Shell>} />
        <Route path="/today" element={<Shell><DailySession /></Shell>} />
        <Route path="/chunks" element={<Shell><Chunks /></Shell>} />
        <Route path="/correct" element={<Shell><Correction /></Shell>} />
        <Route path="/roleplay" element={<Shell><Roleplay /></Shell>} />
        <Route path="/news" element={<Shell><News /></Shell>} />
        <Route path="/reading" element={<Shell><Reading /></Shell>} />
        <Route path="/stories" element={<Shell><Stories /></Shell>} />
        <Route path="/sounds" element={<Shell><Sounds /></Shell>} />
        <Route path="/review" element={<Shell><Review /></Shell>} />
        <Route path="/listening" element={<Shell><Listening /></Shell>} />
        <Route path="/words" element={<Shell><Words /></Shell>} />
        <Route path="/speak" element={<Shell><Hub id="speak" /></Shell>} />
        <Route path="/learn" element={<Shell><Hub id="learn" /></Shell>} />
        <Route path="/remember" element={<Shell><Hub id="remember" /></Shell>} />
        <Route path="/me" element={<Shell><MeRoute /></Shell>} />
        <Route path="/lens" element={<Shell><Lens /></Shell>} />
        {/* El plan se fusionó: hoy está en Inicio y la semana en Progreso. */}
        <Route path="/plan" element={<Navigate to="/progress" replace />} />
        <Route path="/grammar" element={<Shell><Grammar /></Shell>} />
        <Route path="/grammar/:id" element={<Shell><GrammarLesson /></Shell>} />
        <Route path="/mistakes" element={<Shell><Mistakes /></Shell>} />
        <Route path="/dictation" element={<Shell><Dictation /></Shell>} />
        <Route path="/situations" element={<Shell><SituationsRoute /></Shell>} />
        <Route path="/play" element={<Shell><Play /></Shell>} />
        <Route path="/play/:game" element={<Shell><GameRoute /></Shell>} />
        <Route path="/library" element={<Shell><Library /></Shell>} />
        <Route path="/situations/:id" element={<Shell><SituationDetailRoute /></Shell>} />
        <Route path="/progress" element={<Shell><ProgressRoute /></Shell>} />
        <Route path="/profile" element={<Shell><Profile /></Shell>} />
        {/* Galería visual: solo en desarrollo, nunca en producción */}
        {DevGallery && <Route path="/dev/ui" element={<Layout><DevGallery /></Layout>} />}
        {DevRoom && <Route path="/dev/room/:id/:mode" element={<DevRoom />} />}
        <Route path="*" element={<Shell><NotFound /></Shell>} />
      </Routes>
    </Suspense>
  );
}
