"use client";

import { useSyncExternalStore } from "react";

/**
 * Impaginazione da telefono: schermo stretto in verticale, o stretto ma alto. Un telefono in orizzontale usa
 * quella da computer (COMPACT_QUERY). Stessa soglia delle regole mobile di globals.css.
 */
export const MOBILE_QUERY = "(max-width: 860px) and (orientation: portrait), (max-width: 860px) and (min-height: 501px)";
/** Telefono in orizzontale: impaginazione da computer, rimpicciolita. */
export const COMPACT_QUERY = "(orientation: landscape) and (max-height: 500px)";
/** Finestra da computer stretta: la ricerca dei luoghi si accorcia. Stessa soglia in globals.css. */
export const NARROW_QUERY = "(min-width: 861px) and (max-width: 982px) and (min-height: 501px)";
/** Zoom dei pannelli con COMPACT_QUERY: uguale a --ui-zoom in globals.css. */
export const UI_ZOOM_COMPACT = 0.7;

function subscriber(query: string) {
  return (onChange: () => void) => {
    const m = window.matchMedia(query);
    m.addEventListener("change", onChange);
    return () => m.removeEventListener("change", onChange);
  };
}
const subscribeMobile = subscriber(MOBILE_QUERY);
const subscribeCompact = subscriber(COMPACT_QUERY);
const subscribeNarrow = subscriber(NARROW_QUERY);

/** true con l'impaginazione da telefono; false durante il rendering sul server. */
export function useIsMobile(): boolean {
  return useSyncExternalStore(subscribeMobile, () => window.matchMedia(MOBILE_QUERY).matches, () => false);
}

/** true su telefono in orizzontale: impaginazione da computer rimpicciolita. */
export function useIsCompact(): boolean {
  return useSyncExternalStore(subscribeCompact, () => window.matchMedia(COMPACT_QUERY).matches, () => false);
}

/** true con la finestra da computer stretta: la casella di ricerca ha poco spazio. */
export function useIsNarrow(): boolean {
  return useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW_QUERY).matches, () => false);
}
