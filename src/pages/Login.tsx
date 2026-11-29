import Maica from "../components/Maica";
import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "../lib/supabaseClient";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (session) return <Navigate to="/" replace />;

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name } },
        });
        if (error) throw error;
        navigate("/onboarding", { replace: true });
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate("/", { replace: true });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* Panel de marca */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-ink-800 p-12">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-coral text-ink-900 font-display text-2xl font-extrabold">
            B
          </div>
          <span className="font-display text-2xl font-bold">Babelito</span>
        </div>
        <div className="page-enter">
          <p className="eyebrow mb-4">/ˈbæb.əl/ · your english coach</p>
          <h1 className="font-display text-5xl font-extrabold leading-tight">
            Talk every day.
            <br />
            <span className="text-coral">Sound like you mean it.</span>
          </h1>
          <p className="mt-6 max-w-md text-paper-muted">
            A coach that learns how <em>you</em> speak — your level, your mistakes, your goals —
            and adapts every single conversation around them.
          </p>
        </div>
        {/* Onda de voz que "habla" sola: la marca en movimiento. */}
        <div className="flex h-14 items-end gap-1.5" aria-hidden>
          {Array.from({ length: 18 }).map((_, i) => (
            <div
              key={i}
              className="login-wave w-1.5 rounded-full bg-coral/70"
              style={{ height: `${14 + ((i * 37) % 40)}px`, animationDelay: `${-((i * 173) % 1100)}ms` }}
            />
          ))}
        </div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center p-6">
        <div className="page-enter w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-coral text-ink-900 font-display font-extrabold">
              B
            </div>
            <span className="font-display text-xl font-bold">Babelito</span>
          </div>

          <Maica pose="peek" size={96} facing="left" interactive className="-mb-1 -ml-2" label="Maica" />
          <h2 className="font-display text-2xl font-bold mb-1">
            {mode === "signin" ? "Welcome back" : "Create your account"}
          </h2>
          <p className="text-sm text-paper-muted mb-6">
            {mode === "signin" ? "Pick up where you left off." : "Two minutes and you're talking."}
          </p>

          <div className="flex flex-col gap-3">
            {mode === "signup" && (
              <input
                className="input"
                placeholder="Your name" aria-label="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            )}
            <input
              className="input"
              type="email"
              placeholder="Email"
              aria-label="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="relative">
              <input
                className="input pr-11"
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                aria-label="Password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submit()}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-2 top-1/2 -translate-y-1/2 grid h-8 w-8 place-items-center rounded-lg text-paper-muted transition hover:text-paper focus-visible:outline-2 focus-visible:outline-coral"
              >
                {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-coral-deep/40 bg-coral-deep/10 px-4 py-3 text-sm text-coral-soft">
                {error}
              </div>
            )}

            <button className="btn-coral mt-1" onClick={submit} disabled={busy || !email || !password}>
              {busy ? "One sec…" : mode === "signin" ? "Sign in" : "Create account"}
            </button>
          </div>

          <p className="mt-6 text-center text-sm text-paper-muted">
            {mode === "signin" ? "New here?" : "Already have an account?"}{" "}
            <button
              className="text-coral hover:underline"
              onClick={() => {
                setMode(mode === "signin" ? "signup" : "signin");
                setError(null);
              }}
            >
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
