import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { tFor } from "../i18n";
import Maica from "../components/Maica";

/** Dirección que no existe: antes quedaba la pantalla en blanco. */
export default function NotFound() {
  const { profile } = useAuth();
  const t = tFor(profile?.learning_language);
  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-16 text-center animate-fade-up">
      <Maica mood="curious" size="lg" interactive className="mb-4" />
      <h1 className="page-title mb-2">{t("notFound.title")}</h1>
      <p className="mb-6 text-paper-muted">{t("notFound.text")}</p>
      <Link to="/" replace className="btn-coral">{t("notFound.home")}</Link>
    </div>
  );
}
