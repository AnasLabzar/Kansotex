"use client";

import { useState } from "react";
import { brand } from "@/lib/content";
import { useTranslations } from "next-intl";
import { CaptchaShield } from "@/components/CaptchaShield";
import { trackMetaLead } from "@/lib/metaPixel";

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaTimestamp, setCaptchaTimestamp] = useState<number>(0);
  const t = useTranslations("ContactForm");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!captchaToken) {
      alert("Veuillez cocher 'Je ne suis pas un robot'.");
      return;
    }
    setLoading(true);
    
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name"),
      email: formData.get("email"),
      message: formData.get("message"),
      captchaToken,
      _hp_timestamp: captchaTimestamp,
    };

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        setSent(true);
        trackMetaLead({ content_name: "Contact" });
      } else {
        alert("Une erreur s'est produite lors de l'envoi.");
      }
    } catch (error) {
      alert("Erreur de connexion.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      className="mx-auto grid w-full max-w-xl gap-6 text-left"
      onSubmit={handleSubmit}
    >
      {sent ? (
        <p className="font-serif text-2xl italic">
          {t("successMessage")}
        </p>
      ) : (
        <>
          <label className="block">
            <span className="mb-2 block text-[10px] uppercase tracking-[0.28em]">
              {t("name")}
            </span>
            <input
              required
              name="name"
              className="w-full border-b border-[#1c1b19]/30 bg-transparent py-2 outline-none focus:border-[#1c1b19]"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-[10px] uppercase tracking-[0.28em]">
              {t("email")}
            </span>
            <input
              required
              type="email"
              name="email"
              className="w-full border-b border-[#1c1b19]/30 bg-transparent py-2 outline-none focus:border-[#1c1b19]"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-[10px] uppercase tracking-[0.28em]">
              {t("project")}
            </span>
            <textarea
              required
              name="message"
              rows={4}
              className="w-full resize-none border-b border-[#1c1b19]/30 bg-transparent py-2 outline-none focus:border-[#1c1b19]"
            />
          </label>
          <div className="pt-2">
            <CaptchaShield
              onVerify={(token, ts) => {
                setCaptchaToken(token);
                setCaptchaTimestamp(ts);
              }}
              onReset={() => setCaptchaToken(null)}
            />
          </div>

          <button
            type="submit"
            disabled={loading || !captchaToken}
            className="mt-4 justify-self-start text-[11px] uppercase tracking-[0.28em] underline decoration-[0.7px] underline-offset-[10px] disabled:opacity-50 cursor-pointer"
          >
            {loading ? "En cours..." : t("send")}
          </button>
          <p className="text-xs text-[#1c1b19]/60">
            {t("directEmail")}{brand.email}
          </p>
        </>
      )}
    </form>
  );
}
