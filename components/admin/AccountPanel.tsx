"use client";

import { useState } from "react";
import { Button, Card, PageTitle } from "./ui";
import type { AdminFlags } from "./types";

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 py-2.5">
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${ok ? "bg-[#e4f1e7] text-[#22593a]" : "bg-[#f6eedc] text-[#7a5a1c]"}`}
        aria-label={ok ? "OK" : "À faire"}
      >
        {ok ? "✓" : "!"}
      </span>
      <span className="text-sm leading-relaxed">{children}</span>
    </li>
  );
}

export function AccountPanel({ flags }: { flags: AdminFlags }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== confirm) return setMsg({ ok: false, text: "Les deux mots de passe ne correspondent pas." });
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "change_password", currentPassword: current, newPassword: next }),
      });
      const json = await res.json();
      setMsg({ ok: !!json.success, text: json.success ? "Mot de passe mis à jour." : json.error || "Erreur." });
      if (json.success) {
        setCurrent("");
        setNext("");
        setConfirm("");
      }
    } catch {
      setMsg({ ok: false, text: "Connexion impossible." });
    } finally {
      setBusy(false);
    }
  };

  const input = "h-11 w-full rounded-xl border border-[#e5dfd5] bg-[#faf8f5] px-4 text-sm outline-none focus:border-[#161513]";

  return (
    <div className="space-y-5">
      <PageTitle title="Compte admin" eyebrow={flags.adminEmail || "Administrateur"} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Changer le mot de passe" subtitle="12 caractères minimum, majuscules, minuscules et chiffres">
          <form onSubmit={submit} className="space-y-3">
            <input type="password" autoComplete="current-password" placeholder="Mot de passe actuel" value={current} onChange={(e) => setCurrent(e.target.value)} className={input} required />
            <input type="password" autoComplete="new-password" placeholder="Nouveau mot de passe" value={next} onChange={(e) => setNext(e.target.value)} className={input} required />
            <input type="password" autoComplete="new-password" placeholder="Confirmer le nouveau mot de passe" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} required />
            <div className="flex items-center justify-between gap-3">
              <span className={`text-xs ${msg?.ok ? "text-[#22593a]" : "text-[#a3402a]"}`}>{msg?.text}</span>
              <Button type="submit" variant="primary" disabled={busy || !current || !next}>
                {busy ? "…" : "Mettre à jour"}
              </Button>
            </div>
          </form>
        </Card>

        <Card title="État de la configuration">
          <ul className="divide-y divide-[#efe9df]">
            <Check ok={flags.trackingReady}>
              Tables de suivi créées {flags.trackingReady ? "" : <>— lancez <code className="rounded bg-[#f3eee5] px-1">npx prisma db update</code></>}
            </Check>
            <Check ok={flags.sessionSecretSet}>
              Variable <code className="rounded bg-[#f3eee5] px-1">SESSION_SECRET</code> définie dans Vercel
            </Check>
            <Check ok={flags.googleConfigured.ga4}>Google Analytics 4 connecté</Check>
            <Check ok={flags.googleConfigured.gsc}>Google Search Console connecté</Check>
          </ul>
        </Card>
      </div>
    </div>
  );
}
