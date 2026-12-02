"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

// Admin password reset — opened from the email link.

const RULES: { label: string; test: (p: string) => boolean }[] = [
  { label: "12 caractères minimum", test: (p) => p.length >= 12 },
  { label: "Une majuscule", test: (p) => /[A-Z]/.test(p) },
  { label: "Une minuscule", test: (p) => /[a-z]/.test(p) },
  { label: "Un chiffre", test: (p) => /\d/.test(p) },
];

export function AdminResetView({ token, locale }: { token: string; locale: string }) {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [valid, setValid] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const loc = locale === "en" ? "en" : "fr";

  useEffect(() => {
    let active = true;
    if (!token) {
      queueMicrotask(() => {
        if (!active) return;
        setChecking(false);
        setValid(false);
        setTokenError("Ce lien est invalide ou incomplet.");
      });
      return () => {
        active = false;
      };
    }

    fetch(`/api/admin/password/reset?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (res.ok && data.success) {
          setValid(true);
          setMaskedEmail(data.email || null);
        } else {
          setValid(false);
          setTokenError(data.error || "Ce lien est invalide ou a expiré.");
        }
      })
      .catch(() => {
        if (!active) return;
        setValid(false);
        setTokenError("Connexion au serveur impossible.");
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const rulesOk = useMemo(() => RULES.every((r) => r.test(password)), [password]);
  const matches = password.length > 0 && password === confirm;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rulesOk) {
      setError("Veuillez respecter toutes les règles de sécurité.");
      return;
    }
    if (!matches) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setDone(true);
        setTimeout(() => router.push(`/${loc}/admin?reset=ok`), 1400);
      } else {
        setError(data.error || "Impossible de mettre à jour le mot de passe.");
      }
    } catch {
      setError("Connexion au serveur impossible.");
    } finally {
      setSaving(false);
    }
  };

  const input =
    "h-12 w-full rounded-xl border border-[#e5dfd5] bg-[#faf8f5] px-4 text-base sm:text-sm text-[#161513] outline-none transition focus:border-[#161513] focus:bg-white focus:ring-4 focus:ring-[#161513]/5";

  return (
    <div className="min-h-screen bg-[#f8f6f0] font-sans text-[#161513] antialiased flex flex-col justify-between p-6 sm:p-10">
      <div className="flex items-center justify-between">
        <Link href={`/${loc}/admin`} aria-label="Retour connexion">
          <Image src="/KANSOTEX-marque-Black.png" alt="Kansotex" width={160} height={38} className="h-auto w-[130px]" />
        </Link>
        <Link href={`/${loc}/admin`} className="text-xs font-medium text-[#161513]/60 hover:text-[#161513]">
          Retour à la connexion
        </Link>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto my-10 w-full max-w-[400px] rounded-2xl border border-[#e5dfd5] bg-white p-7 shadow-sm"
      >
        {checking ? (
          <div className="py-10 text-center">
            <div className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-[#161513] border-t-transparent" />
            <p className="mt-4 text-sm text-[#161513]/60">Vérification du lien de sécurité…</p>
          </div>
        ) : !valid ? (
          <div className="space-y-4 text-center py-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">Lien expiré</p>
            <h1 className="font-termina text-[18px] uppercase leading-tight">Lien invalide</h1>
            <p className="text-sm text-[#161513]/65">{tokenError}</p>
            <Link
              href={`/${loc}/admin?forgot=1`}
              className="mt-3 inline-flex h-11 w-full items-center justify-center rounded-full bg-[#161513] font-termina text-[10px] uppercase tracking-[0.2em] text-[#faf8f5] hover:bg-black"
            >
              Demander un nouveau lien
            </Link>
          </div>
        ) : done ? (
          <div className="py-8 text-center space-y-3">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#161513] text-[#c5a059]">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h1 className="font-termina text-[17px] uppercase">Mot de passe mis à jour</h1>
            <p className="text-sm text-[#161513]/60">Redirection vers la page de connexion…</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#c5a059]">Sécurité Administration</p>
              <h1 className="mt-1 font-termina text-[18px] uppercase leading-tight">Nouveau mot de passe</h1>
              {maskedEmail && (
                <p className="mt-1.5 text-xs text-[#161513]/60">
                  Compte : <span className="font-medium text-[#161513]">{maskedEmail}</span>
                </p>
              )}
            </div>

            <label className="block space-y-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#161513]/55">
                Nouveau mot de passe
              </span>
              <span className="relative block">
                <input
                  type={showPw ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${input} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  aria-label={showPw ? "Masquer" : "Afficher"}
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

            <ul className="grid grid-cols-2 gap-1.5 text-[11px]">
              {RULES.map((r) => {
                const ok = r.test(password);
                return (
                  <li key={r.label} className={`flex items-center gap-1.5 ${ok ? "text-[#235334]" : "text-[#161513]/45"}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${ok ? "bg-[#2f7a45]" : "bg-[#d6cfc2]"}`} />
                    {r.label}
                  </li>
                );
              })}
            </ul>

            <label className="block space-y-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#161513]/55">
                Confirmer le mot de passe
              </span>
              <input
                type={showPw ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={input}
              />
            </label>

            {error && (
              <p role="alert" className="rounded-xl border border-[#b4532a]/25 bg-[#b4532a]/5 px-3 py-2 text-xs text-[#8a3b1c]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving || !rulesOk || !matches}
              className="h-12 w-full rounded-full bg-[#161513] font-termina text-[10px] uppercase tracking-[0.22em] text-[#faf8f5] transition hover:bg-black disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Enregistrement…" : "Enregistrer le mot de passe"}
            </button>
          </form>
        )}
      </motion.div>

      <p className="text-center text-[11px] text-[#161513]/40">Kansotex · Marrakech</p>
    </div>
  );
}
