"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";

// =============================================================================
// Admin sign-in — app-like opening sequence, then a split brand layout.
// Never pre-fill or display credentials on this page.
// =============================================================================

const INTRO_KEY = "ktx_admin_intro_seen";
const EMAIL_KEY = "ktx_admin_email";

// The intro is rendered on the server and animated in pure CSS, so it plays
// immediately (no flash of the form before JavaScript loads). A tiny inline
// script hides it on later visits in the same browser session.
const INTRO_CSS = `
.ktx-intro{animation:ktxIntroOut .75s cubic-bezier(.76,0,.24,1) 2.1s forwards}
.ktx-intro-logo{animation:ktxLogoIn 1.1s cubic-bezier(.22,1,.36,1) both}
.ktx-intro-line{transform-origin:left;animation:ktxLine 1s cubic-bezier(.65,0,.35,1) .55s both}
.ktx-intro-sub{animation:ktxFadeUp .6s ease-out 1.05s both}
.ktx-intro-foot{animation:ktxFade .6s ease-out 1.3s both}
.ktx-form{animation:ktxFadeUp .6s cubic-bezier(.22,1,.36,1) 2.35s both}
@keyframes ktxIntroOut{to{transform:translateY(-100%);visibility:hidden}}
@keyframes ktxLogoIn{from{opacity:0;transform:scale(.94);filter:blur(6px)}to{opacity:1;transform:none;filter:none}}
@keyframes ktxLine{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes ktxFadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes ktxFade{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.ktx-intro{display:none}.ktx-form{animation:none}}
`;

// Injects a <style> instead of touching React-managed attributes (no hydration mismatch)
const INTRO_SCRIPT = `try{if(sessionStorage.getItem("${INTRO_KEY}")){var s=document.createElement("style");s.textContent=".ktx-intro{display:none}.ktx-form{animation-delay:.05s}";document.head.appendChild(s)}sessionStorage.setItem("${INTRO_KEY}","1")}catch(e){}`;

function Intro() {
  return (
    <div
      className="ktx-intro fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#161513]"
      onClick={(e) => (e.currentTarget.style.display = "none")}
      aria-hidden
    >
      <div className="ktx-intro-logo">
        <Image src="/KANSOTEX-marque-1-white.png" alt="" width={500} height={120} className="h-auto w-[190px] sm:w-[240px]" priority />
      </div>
      <span className="ktx-intro-line mt-6 block h-px w-[190px] bg-[#c5a059] sm:w-[240px]" />
      <p className="ktx-intro-sub mt-5 text-[10px] font-semibold uppercase tracking-[0.45em] text-[#c5a059]">Command Center</p>
      <p className="ktx-intro-foot absolute bottom-10 text-[10px] uppercase tracking-[0.3em] text-[#faf8f5]/30">Marrakech · Maison textile depuis 2012</p>
    </div>
  );
}

function greeting() {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: "Africa/Casablanca" }));
  return h < 5 ? "Bonne nuit" : h < 18 ? "Bonjour" : "Bonsoir";
}

export function AdminLoginView() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [welcome, setWelcome] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hello, setHello] = useState("Bonjour");
  const [mode, setMode] = useState<"login" | "forgot" | "sent">("login");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        setEmail(localStorage.getItem(EMAIL_KEY) || "");
      } catch {
        // storage blocked
      }
      setHello(greeting());
      const q = new URLSearchParams(window.location.search);
      if (q.get("forgot") === "1") setMode("forgot");
      if (q.get("reset") === "ok") {
        setNotice("Mot de passe mis à jour. Connectez-vous avec votre nouveau mot de passe.");
      }
    });
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        try {
          localStorage.setItem(EMAIL_KEY, email.trim());
        } catch {
          // ignore
        }
        setWelcome(data.user?.firstName || "");
        setTimeout(() => router.refresh(), 1100);
        return;
      }
      setError(data.error || "Identifiants invalides.");
      setPassword("");
    } catch {
      setError("Connexion au serveur impossible.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/password/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), locale: window.location.pathname.split("/")[1] }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) setMode("sent");
      else setError(data.error || "Envoi impossible. Réessayez.");
    } catch {
      setError("Connexion au serveur impossible.");
    } finally {
      setIsLoading(false);
    }
  };

  const input =
    "h-12 w-full rounded-xl border border-[#e5dfd5] bg-[#faf8f5] px-4 text-base sm:text-sm text-[#161513] outline-none transition focus:border-[#161513] focus:bg-white focus:ring-4 focus:ring-[#161513]/5";

  return (
    <div className="min-h-screen bg-[#f8f6f0] font-sans text-[#161513] antialiased">
      <style dangerouslySetInnerHTML={{ __html: INTRO_CSS }} />
      <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />
      <Intro />

      <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
        {/* Brand side */}
        <div className="relative h-[34vh] min-h-[220px] overflow-hidden lg:h-auto">
          <Image src="/demande-lit/lit-principale.jpg" alt="" fill priority sizes="(min-width: 1024px) 55vw, 100vw" className="object-cover object-[60%_45%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#161513]/90 via-[#161513]/35 to-[#161513]/10 lg:bg-gradient-to-r lg:from-[#161513]/85 lg:via-[#161513]/40" />
          <div className="absolute inset-0 flex flex-col justify-between p-6 text-[#faf8f5] sm:p-10">
            <Image src="/KANSOTEX-marque-1-white.png" alt="Kansotex" width={500} height={120} className="h-auto w-[120px] sm:w-[140px]" />
            <div className="max-w-md">
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#c5a059]">Command Center</p>
              <h2 className="mt-3 hidden font-termina text-[26px] uppercase leading-[1.12] lg:block">
                Chaque demande,
                <br />
                chaque commande,
                <br />
                en temps reel
              </h2>
              <ul className="mt-6 hidden space-y-2 text-sm text-[#faf8f5]/75 lg:block">
                {["Demandes et commandes notifiées en direct", "Parcours complet de chaque visiteur", "Google Analytics et Search Console réunis"].map((t) => (
                  <li key={t} className="flex items-center gap-3">
                    <span className="h-1 w-1 rounded-full bg-[#c5a059]" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Form side */}
        <div className="relative -mt-8 flex items-start justify-center rounded-t-[28px] bg-[#f8f6f0] px-5 pb-12 pt-10 sm:px-8 lg:mt-0 lg:items-center lg:rounded-none">
          <div className="ktx-form w-full max-w-[380px]">
            <AnimatePresence mode="wait">
              {welcome !== null ? (
                <motion.div key="welcome" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="py-10 text-center">
                  <motion.div
                    className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#161513] text-[#c5a059]"
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  >
                    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </motion.div>
                  <p className="mt-6 text-lg font-bold">
                    {hello}
                    {welcome ? ` ${welcome}` : ""}
                  </p>
                  <p className="mt-1 text-sm text-[#161513]/55">Ouverture de votre tableau de bord…</p>
                  <div className="mx-auto mt-6 h-0.5 w-32 overflow-hidden rounded-full bg-[#e5dfd5]">
                    <motion.div className="h-full bg-[#c5a059]" initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ duration: 1, ease: "easeInOut" }} />
                  </div>
                </motion.div>
              ) : mode === "sent" ? (
                <motion.div key="sent" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">Email envoyé</p>
                    <h1 className="mt-1 font-termina text-[19px] uppercase leading-tight">Verifiez votre boite</h1>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#161513]/70">
                      Si un compte administrateur correspond à <strong>{email}</strong>, un lien de réinitialisation valable 30 minutes vient d&apos;être envoyé.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode("login");
                    }}
                    className="h-12 w-full rounded-full bg-[#161513] font-termina text-[10px] uppercase tracking-[0.22em] text-[#faf8f5] transition hover:bg-black cursor-pointer"
                  >
                    Retour connexion
                  </button>
                </motion.div>
              ) : mode === "forgot" ? (
                <motion.form key="forgot" onSubmit={handleForgot} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">Récupération</p>
                    <h1 className="mt-1 font-termina text-[19px] uppercase leading-tight">Mot de passe oublie</h1>
                    <p className="mt-2 text-[13px] text-[#161513]/60">
                      Saisissez votre email administrateur pour recevoir un lien sécurisé.
                    </p>
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#161513]/55">Email</span>
                    <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
                  </label>

                  {error && (
                    <p role="alert" className="rounded-xl border border-[#b4532a]/25 bg-[#b4532a]/5 px-3 py-2 text-xs text-[#8a3b1c]">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="h-12 w-full rounded-full bg-[#161513] font-termina text-[10px] uppercase tracking-[0.22em] text-[#faf8f5] transition hover:bg-black disabled:opacity-70 cursor-pointer"
                  >
                    {isLoading ? "Envoi en cours" : "Envoyer le lien"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setMode("login");
                    }}
                    className="w-full text-center text-xs font-medium text-[#161513]/55 hover:text-[#161513] cursor-pointer"
                  >
                    Retour à la connexion
                  </button>
                </motion.form>
              ) : (
                <motion.form key="form" onSubmit={handleLogin} exit={{ opacity: 0, y: -8 }} className="space-y-5">
                  <div>
                    <p className="text-sm text-[#161513]/55">{hello}</p>
                    <h1 className="mt-1 font-termina text-[20px] uppercase leading-tight">Connexion</h1>
                    <p className="mt-2 text-[13px] text-[#161513]/55">Espace réservé à la direction Kansotex.</p>
                  </div>

                  {notice && (
                    <p className="rounded-xl border border-[#2f7a45]/25 bg-[#edf5ef] px-3 py-2.5 text-xs text-[#235334]">
                      {notice}
                    </p>
                  )}

                  <label className="block space-y-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#161513]/55">Email</span>
                    <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.18em] text-[#161513]/55">
                      <span>Mot de passe</span>
                      <span className="flex items-center gap-3">
                        {capsLock && <span className="normal-case tracking-normal text-[#a3402a]">Majuscules</span>}
                        <button
                          type="button"
                          onClick={() => {
                            setError(null);
                            setNotice(null);
                            setMode("forgot");
                          }}
                          className="normal-case tracking-normal font-medium text-[#9c7a38] hover:text-[#161513] cursor-pointer"
                        >
                          Oublié ?
                        </button>
                      </span>
                    </span>
                    <span className="relative block">
                      <input
                        type={showPw ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
                        className={`${input} pr-12`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((v) => !v)}
                        aria-label={showPw ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                        className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#161513]/45 hover:text-[#161513] cursor-pointer"
                      >
                        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7">
                          {showPw ? (
                            <path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 4.2A10 10 0 0 1 12 4c5 0 9 4.5 10 8a12.6 12.6 0 0 1-3.1 4.4M6.1 6.1A12.4 12.4 0 0 0 2 12c1 3.5 5 8 10 8a9.8 9.8 0 0 0 4.2-.9" strokeLinecap="round" />
                          ) : (
                            <>
                              <path d="M2 12c1-3.5 5-8 10-8s9 4.5 10 8c-1 3.5-5 8-10 8S3 15.5 2 12Z" />
                              <circle cx="12" cy="12" r="3" />
                            </>
                          )}
                        </svg>
                      </button>
                    </span>
                  </label>

                  <AnimatePresence>
                    {error && (
                      <motion.p
                        role="alert"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1, x: [0, -6, 6, -3, 0] }}
                        exit={{ opacity: 0 }}
                        className="rounded-xl border border-[#b4532a]/25 bg-[#b4532a]/5 px-3 py-2 text-xs text-[#8a3b1c]"
                      >
                        {error}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="group relative h-12 w-full overflow-hidden rounded-full bg-[#161513] font-termina text-[10px] uppercase tracking-[0.22em] text-[#faf8f5] transition hover:bg-black disabled:opacity-70 cursor-pointer"
                  >
                    <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-[#c5a059]/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
                    {isLoading ? (
                      <span className="inline-flex items-center gap-2">
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      </span>
                    ) : (
                      "Se connecter"
                    )}
                  </button>

                  <p className="flex items-center justify-center gap-2 pt-2 text-[11px] text-[#161513]/40">
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <rect x="5" y="11" width="14" height="9" rx="2" />
                      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                    </svg>
                    Connexion chiffrée · session de 12 h
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
