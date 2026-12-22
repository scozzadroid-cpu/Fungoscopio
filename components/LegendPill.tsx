"use client";

import { useEffect, useState } from "react";
import type { LayerDef } from "@/lib/layers";
import { useI18n } from "@/lib/i18n";
import { layerGradient } from "./Sidebar";

/** Spazio occupato in basso dalla linea del tempo: legenda e pulsante le stanno sopra, aperta, ridotta o nascosta. */
export function useTimelineTop(key: unknown): number {
  const [bottom, setBottom] = useState(0);
  useEffect(() => {
    const app = document.querySelector<HTMLElement>(".app");
    const el = document.querySelector<HTMLElement>(".timeline, .timeline-pill");
    if (!app || !el) {
      setBottom(0);
      return;
    }
    const measure = () => setBottom(Math.max(0, Math.round(app.getBoundingClientRect().bottom - el.getBoundingClientRect().top)));
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(app);
    seen.observe(el);
    return () => seen.disconnect();
  }, [key]);
  return bottom;
}

/** Su telefono: la scala dei colori sempre in vista sopra la linea del tempo; un tocco apre la legenda intera. */
export default function LegendPill({ layer, bottom, onOpen }: { layer: LayerDef; bottom: number; onOpen: () => void }) {
  const { t } = useI18n();
  return (
    <button data-legend-btn aria-expanded={false} className="legend-pill glass" style={{ bottom: Math.max(bottom, 26) + 8 }} onClick={onOpen} aria-label={t("Mostra la legenda di colori e simboli")}>
      <i style={{ background: layerGradient(layer) }} aria-hidden />
      {t("Legenda")}
    </button>
  );
}
