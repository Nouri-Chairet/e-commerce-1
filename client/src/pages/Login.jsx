import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const nav = useNavigate();
  const { login, register, user } = useAuth();

  // mode: "login" | "register"
  const [mode, setMode] = useState("login");

  // fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // ui states
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  // if already logged in -> go home
  useMemo(() => {
    if (user) nav("/");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  function resetAlerts() {
    setMsg("");
    setErr("");
  }

  function switchMode(next) {
    resetAlerts();
    setMode(next);
    setShowPwd(false);
    // keep email if you want, but reset password + name for clean UX
    setPassword("");
    if (next === "login") setName("");
  }

  async function onSubmit(e) {
    e.preventDefault();
    resetAlerts();

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (!cleanEmail || !password) {
      setErr("Email et mot de passe sont obligatoires.");
      return;
    }
    if (mode === "register" && !cleanName) {
      setErr("Nom est obligatoire pour créer un compte.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "login") {
        await login(cleanEmail, password);
        setMsg("Connexion réussie ✅");
      } else {
        await register(cleanName, cleanEmail, password);
        setMsg("Compte créé ✅");
      }

      // redirect home
      nav("/");
    } catch (e2) {
      if (e2?.code === "ECONNREFUSED" || e2?.message?.includes("Network Error") || e2?.message?.includes("se connecter au serveur")) {
        setErr("Erreur réseau : Le serveur n'est pas accessible. Vérifiez votre connexion.");
      } else {
        const m = e2?.response?.data?.message || e2?.message || "Erreur. Vérifie tes informations.";
        setErr(m);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="zellige-bg min-h-screen py-12">
      <div className="mx-auto max-w-6xl px-4 grid lg:grid-cols-2 gap-10 items-stretch">
        {/* LEFT (visual girly block) */}
        <section className="hidden lg:block rounded-3xl bg-gradient-to-br from-[#faf8f3] to-[#f5f1e8] border border-[#e8e0d3] p-12">
          <div className="h-full flex flex-col justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-[#6b6b6b] font-medium mb-4">Tradivarus</p>
              <h1 className="text-5xl font-semibold text-[#1a1a1a] leading-tight mb-6" style={{ fontFamily: "'Playfair Display', serif" }}>
                Bienvenue ✨
              </h1>
              <p className="text-[#6b6b6b] leading-relaxed">
                Connectez-vous pour accéder à votre panier, passer commande et suivre vos achats.
              </p>
            </div>

            <div className="space-y-2 text-sm text-[#6b6b6b]">
              <p className="font-semibold text-[#800020]">Paiement à la livraison</p>
              <p>Héritage Tunisien • Support Tradivarus</p>
            </div>
          </div>
        </section>

        {/* RIGHT (form) */}
        <section className="rounded-3xl border border-[#e8e0d3] bg-white p-8 shadow-sm">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 className="text-3xl font-semibold text-[#1a1a1a]" style={{ fontFamily: "'Playfair Display', serif" }}>
              {mode === "login" ? "Connexion" : "Créer un compte"}
            </h2>

            {/* mode switch */}
            <div className="flex rounded-full border border-[#e8e0d3] p-1 bg-[#faf8f3]">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={[
                  "px-5 py-2 text-xs font-medium rounded-full transition-all duration-200",
                  mode === "login" ? "bg-[#800020] text-white shadow-sm" : "text-[#6b6b6b] hover:text-[#800020]",
                ].join(" ")}
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className={[
                  "px-5 py-2 text-xs font-medium rounded-full transition-all duration-200",
                  mode === "register" ? "bg-[#800020] text-white shadow-sm" : "text-[#6b6b6b] hover:text-[#800020]",
                ].join(" ")}
              >
                Inscription
              </button>
            </div>
          </div>

          <p className="text-sm text-[#6b6b6b] mb-6">
            {mode === "login"
              ? "Pas encore de compte ? Créez-en un."
              : "Déjà un compte ? Connectez-vous."}
          </p>

          {/* alerts */}
          {err && (
            <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {err}
            </div>
          )}
          {msg && (
            <div className="mt-5 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {msg}
            </div>
          )}

          <form onSubmit={onSubmit} className="space-y-5">
            {mode === "register" && (
              <div>
                <label className="block text-sm font-medium text-[#1a1a1a] mb-2">Nom</label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Votre nom complet"
                  className="h-12 w-full rounded-xl border border-[#e8e0d3] bg-white px-4 text-sm text-[#1a1a1a] placeholder:text-[#6b6b6b] outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/20 transition-all"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-[#1a1a1a] mb-2">Email</label>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@example.com"
                type="email"
                autoComplete="email"
                className="h-12 w-full rounded-xl border border-[#e8e0d3] bg-white px-4 text-sm text-[#1a1a1a] placeholder:text-[#6b6b6b] outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/20 transition-all"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1a1a1a] mb-2">Mot de passe</label>
              <div className="relative">
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  type={showPwd ? "text" : "password"}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className="h-12 w-full rounded-xl border border-[#e8e0d3] bg-white pl-4 pr-12 text-sm text-[#1a1a1a] placeholder:text-[#6b6b6b] outline-none focus:border-[#800020] focus:ring-2 focus:ring-[#800020]/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 h-8 w-8 grid place-items-center rounded-lg hover:bg-[#faf8f3] transition-colors"
                  title={showPwd ? "Masquer" : "Afficher"}
                >
                  {showPwd ? (
                    <EyeOff className="h-4 w-4 text-[#6b6b6b]" />
                  ) : (
                    <Eye className="h-4 w-4 text-[#6b6b6b]" />
                  )}
                </button>
              </div>
            </div>

            <button
              disabled={loading}
              className={[
                "h-14 w-full rounded-xl px-6 text-sm font-semibold transition-all duration-200",
                loading 
                  ? "bg-[#800020]/50 text-white cursor-not-allowed" 
                  : "bg-[#800020] text-white hover:bg-[#5e0018] shadow-md hover:shadow-lg",
              ].join(" ")}
              type="submit"
            >
              {loading ? "Chargement..." : mode === "login" ? "Se connecter" : "Créer un compte"}
            </button>

            <p className="text-xs text-[#6b6b6b] text-center">
              En continuant, vous acceptez nos conditions d'utilisation.
            </p>
          </form>
        </section>
      </div>
    </main>
  );
}
