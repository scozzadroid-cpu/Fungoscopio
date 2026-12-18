"use client";

import { useEffect, useState } from "react";

/** Richiamo su un pulsante mai usato: vero finché non lo si tocca la prima volta, poi ricordato in localStorage. */
export function useCallout(key: string): [boolean, () => void] {
  const [calling, setCalling] = useState(false);
  useEffect(() => {
    try {
      setCalling(window.localStorage.getItem(key) === null);
    } catch {
      // senza localStorage non si insiste
    }
  }, [key]);
  const done = () => {
    if (!calling) return;
    setCalling(false);
    try {
      window.localStorage.setItem(key, "1");
    } catch {
      // niente da ricordare
    }
  };
  return [calling, done];
}
