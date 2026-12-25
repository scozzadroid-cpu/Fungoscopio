"use client";

import { useEffect, useRef, type RefObject } from "react";

interface Layer {
  box: () => HTMLElement | null;
  close: () => void;
  level: number;
  /** Prende il fuoco e lo tiene dentro finché è aperto. */
  focus: boolean;
}

/** Gli strati aperti sopra la mappa: schede, foto ingrandite, avviso, tour, riquadro dei sosia. */
const layers: Layer[] = [];

/** Lo strato in vista: quello di livello più alto e, a pari livello, l'ultimo aperto. */
const topLayer = () => layers.reduce<Layer | null>((a, b) => (a && a.level > b.level ? a : b), null);

/** Con uno strato aperto le scorciatoie della mappa (H, /) ed Esc dei pannelli sotto non rispondono. */
export const hasLayers = () => layers.length > 0;

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select, textarea, summary, [tabindex]:not([tabindex="-1"])';
const focusables = (box: HTMLElement) =>
  [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.checkVisibility?.({ visibilityProperty: true }) ?? el.getClientRects().length > 0);

/** Il fuoco va sull'elemento segnato con `data-focus`, se c'è, altrimenti sul riquadro intero. */
const enter = (box: HTMLElement | null) => (box?.querySelector<HTMLElement>("[data-focus]") ?? box)?.focus({ preventScroll: true });

function onKey(e: KeyboardEvent) {
  const top = topLayer();
  if (!top || e.defaultPrevented) return;
  if (e.key === "Escape") return top.close();
  const box = top.box();
  if (e.key !== "Tab" || !top.focus || !box) return;
  const list = focusables(box);
  const at = document.activeElement;
  const first = list[0] ?? box;
  const last = list[list.length - 1] ?? box;
  if (!box.contains(at)) (e.shiftKey ? last : first).focus();
  else if (e.shiftKey && (at === first || at === box)) last.focus();
  else if (!e.shiftKey && at === last) first.focus();
  else return;
  e.preventDefault();
}

/**
 * Uno strato sopra la mappa. Esc chiude solo quello in vista; con `focus` il fuoco entra all'apertura, il Tab resta
 * dentro e alla chiusura si torna da dove si era partiti. `level`: 1 per avviso e tour, che stanno sopra le schede.
 */
export function useLayer(ref: RefObject<HTMLElement | null>, onClose: () => void, { open = true, level = 0, focus = true } = {}) {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const layer: Layer = { box: () => ref.current, close: () => closeRef.current(), level, focus };
    const from = document.activeElement as HTMLElement | null;
    if (!layers.length) window.addEventListener("keydown", onKey);
    layers.push(layer);
    if (focus && topLayer() === layer) enter(ref.current);
    return () => {
      layers.splice(layers.indexOf(layer), 1);
      if (!layers.length) window.removeEventListener("keydown", onKey);
      if (!focus) return;
      const below = topLayer();
      const box = below?.focus ? below.box() : null;
      if (from?.isConnected && from !== document.body && (!box || box.contains(from))) from.focus({ preventScroll: true });
      else enter(box);
    };
  }, [ref, open, level, focus]);
}

/** Una scheda a tutto schermo: gli attributi da mettere sul suo riquadro. */
export function useDialog<T extends HTMLElement = HTMLElement>(onClose: () => void) {
  const ref = useRef<T>(null);
  useLayer(ref, onClose);
  return { ref, role: "dialog", "aria-modal": true, tabIndex: -1 } as const;
}
