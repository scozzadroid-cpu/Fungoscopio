"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Stato dell'interfaccia ricordato nel browser (pannelli, sfondo, opacità).
 * localStorage può mancare (navigazione privata, anteprime): in quel caso vale il default.
 * `firstVisit` corregge il default nel browser quando non c'è nulla di salvato (es. su telefono).
 */
export function usePersistentState<T extends object>(
  key: string,
  initial: T,
  firstVisit?: () => Partial<T>,
): [T, (update: Partial<T>) => void] {
  const [state, setState] = useState<T>(initial);

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {}
    if (raw) setState((s) => ({ ...s, ...JSON.parse(raw) }));
    else if (firstVisit) setState((s) => ({ ...s, ...firstVisit() }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (patch: Partial<T>) =>
      setState((s) => {
        const next = { ...s, ...patch };
        try {
          window.localStorage.setItem(key, JSON.stringify(next));
        } catch {}
        return next;
      }),
    [key],
  );

  return [state, update];
}
