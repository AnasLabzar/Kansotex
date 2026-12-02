"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Minimal fetch hook: refetches when `url` changes, exposes reload(). */
export function useApi<T>(url: string | null, opts?: { refreshMs?: number }) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!url);
  const seq = useRef(0);

  const load = useCallback(async () => {
    if (!url) return;
    const my = ++seq.current;
    setLoading(true);
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (res.status === 401) {
        window.location.reload();
        return;
      }
      const json = await res.json();
      if (my !== seq.current) return;
      if (!res.ok || json.success === false) {
        setError(json.error || `Erreur ${res.status}`);
      } else {
        setData(json as T);
        setError(null);
      }
    } catch {
      if (my === seq.current) setError("Connexion impossible.");
    } finally {
      if (my === seq.current) setLoading(false);
    }
  }, [url]);

  useEffect(() => {
    queueMicrotask(load);
  }, [load]);

  useEffect(() => {
    if (!opts?.refreshMs) return;
    const t = setInterval(load, opts.refreshMs);
    return () => clearInterval(t);
  }, [load, opts?.refreshMs]);

  return { data, error, loading, reload: load, setData };
}
