"use client";

import { useEffect, useState } from "react";
import type { SearchSuggestions } from "@/lib/data/search";

/*
  Asks /api/search for results a short moment after typing stops.
  Remembers recent answers, so going back to an earlier search is instant.
*/

const memory = new Map<string, SearchSuggestions>();

export function useSearch(query: string, delay = 200) {
  const q = query.replace(/\s+/g, " ").trim().slice(0, 100);
  const [state, setState] = useState<{
    q: string;
    data: SearchSuggestions | null;
    failed: boolean;
  }>({
    q: "",
    data: null,
    failed: false,
  });

  useEffect(() => {
    if (!q || memory.has(q)) return;
    const controller = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as SearchSuggestions;
        memory.set(q, data);
        setState({ q, data, failed: false });
      } catch (e) {
        if ((e as Error).name !== "AbortError")
          setState({ q, data: null, failed: true });
      }
    }, delay);
    return () => {
      window.clearTimeout(t);
      controller.abort();
    };
  }, [q, delay]);

  const remembered = q ? memory.get(q) : undefined;
  const data = remembered ?? (state.q === q ? state.data : null);
  return {
    q,
    data,
    loading: !!q && !data && !(state.q === q && state.failed),
    failed: state.q === q && state.failed,
  };
}
