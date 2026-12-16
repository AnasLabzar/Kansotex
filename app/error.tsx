"use client";

import { useEffect } from "react";

// Branded error page. The technical detail goes to the server/browser console only,
// never to visitors or search engines.
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center bg-[#f3eee6] px-6 text-center text-[#1c1b19]">
      <meta name="robots" content="noindex" />
      <p className="font-termina text-[10px] font-bold uppercase tracking-[0.3em] text-[#a49a8d]">Kansotex</p>
      <h1 className="mt-4 font-termina text-xl font-bold uppercase tracking-[0.12em] sm:text-2xl">
        Une erreur est survenue
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-[#1c1b19]/70">
        Cette page n&apos;a pas pu s&apos;afficher. Réessayez dans un instant ou contactez-nous au +212 5 24 20 09 96.
        <br />
        This page could not be displayed. Please try again in a moment.
      </p>
      {error.digest ? (
        <p className="mt-3 text-[11px] text-[#1c1b19]/40">Ref. {error.digest}</p>
      ) : null}
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <button
          onClick={() => reset()}
          className="font-termina text-[10px] font-bold uppercase tracking-[0.2em] underline underline-offset-8"
        >
          Réessayer / Try again
        </button>
        <a href="/fr" className="font-termina text-[10px] font-bold uppercase tracking-[0.2em] underline underline-offset-8">
          Accueil / Home
        </a>
      </div>
    </div>
  );
}
