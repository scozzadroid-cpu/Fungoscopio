"use client";

import { useEffect } from "react";

/** Sotto questo tempo in secondo piano (una telefonata, un messaggio) non si ricarica: si perderebbe la vista in corso. */
const AWAY_MS = 5 * 60 * 1000;

/**
 * Un'app lasciata aperta sul telefono non si ricarica da sola e resta alla versione di giorni prima. Quando si torna dopo
 * un po', se ne è uscita una nuova, la pagina si ricarica subito, prima che si ricominci a usarla.
 */
export function useFreshVersion() {
  useEffect(() => {
    const mine = process.env.NEXT_PUBLIC_BUILD;
    if (!mine || mine === "dev") return;
    let left: number | null = null;
    const check = async () => {
      if (document.visibilityState === "hidden") {
        left = Date.now();
        return;
      }
      if (left === null || Date.now() - left < AWAY_MS) return;
      left = null;
      try {
        const res = await fetch("/api/version", { cache: "no-store" });
        const { build } = await res.json();
        // solo se risponde davvero un'altra versione: senza rete si resta dove si è
        if (res.ok && build && build !== mine) window.location.reload();
      } catch {
        // offline
      }
    };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);
}
