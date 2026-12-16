"use client";

import { useEffect } from "react";

// Last-resort error page (the root layout itself failed). No stack traces in the HTML.
export default function GlobalError({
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
    <html lang="fr">
      <head>
        <meta name="robots" content="noindex" />
        <title>Kansotex — Erreur</title>
      </head>
      <body style={{ margin: 0, background: "#f3eee6", color: "#1c1b19", fontFamily: "system-ui, sans-serif" }}>
        <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "2rem", textAlign: "center" }}>
          <p style={{ fontSize: 11, letterSpacing: "0.3em", textTransform: "uppercase", color: "#a49a8d" }}>Kansotex</p>
          <h1 style={{ fontSize: 22, letterSpacing: "0.1em", textTransform: "uppercase" }}>Une erreur est survenue</h1>
          <p style={{ maxWidth: 420, fontSize: 14, lineHeight: 1.6, opacity: 0.7 }}>
            Réessayez dans un instant ou contactez-nous au +212 5 24 20 09 96.
            <br />
            Something went wrong. Please try again in a moment.
          </p>
          {error.digest ? <p style={{ fontSize: 11, opacity: 0.4 }}>Ref. {error.digest}</p> : null}
          <div style={{ display: "flex", gap: 24, marginTop: 24 }}>
            <button onClick={() => reset()} style={{ background: "none", border: 0, textDecoration: "underline", cursor: "pointer", fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase" }}>
              Réessayer
            </button>
            <a href="/fr" style={{ color: "inherit", fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase" }}>
              Accueil
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
