"use client";

import { useEffect, useState } from "react";

/** Flat raw form state: what inputs hold before validation. */
export type RawValues = Record<string, string>;

/** Reads the keys present in `defaults` from the query string; missing keys keep their default. */
export function readParams<T extends RawValues>(params: URLSearchParams, defaults: T): T {
  const result: RawValues = { ...defaults };
  for (const key of Object.keys(defaults)) {
    const value = params.get(key);
    if (value !== null) result[key] = value;
  }
  return result as T;
}

/** Keeps the URL in sync with `query` (without adding history entries) so simulations can be shared. */
export function useSyncQueryString(query: string | null) {
  useEffect(() => {
    if (query === null) return;
    const url = `${window.location.pathname}${query ? `?${query}` : ""}`;
    if (url !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [query]);
}

/** "Copy link" helper: returns a callback and a transient status for the button label. */
export function useCopyLink() {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2_500);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  };

  return { status, copy };
}
