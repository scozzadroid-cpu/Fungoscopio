"use client";

import { useEffect, type ReactNode } from "react";
import type { LayerDef } from "@/lib/layers";
import { useI18n } from "@/lib/i18n";
import { SkullIcon, TwinsIcon, WarningIcon, WizardHatIcon } from "./Edibility";
import { Legend, layerGradient } from "./Sidebar";
import { hasLayers } from "./useLayer";

interface Props {
  layer: LayerDef;
  /** Opacità scelta per la mappa: la scala dei colori si sbiadisce allo stesso modo. */
  opacity: number;
  /** Su telefono: distanza dal fondo, per stare sopra la linea del tempo. */
  bottom: number | null;
  showSightings: boolean;
  showZones: boolean;
  onClose: () => void;
}

// esagono a punta in su, come le celle H3 sulla mappa
const HEX = "9,1.5 15.5,5.25 15.5,12.75 9,16.5 2.5,12.75 2.5,5.25";

/** Legenda dei colori e dei simboli della mappa, poi delle icone di tossicità; si nasconde con la ×. */
export default function MapLegend({ layer, opacity, bottom, showSightings, showZones, onClose }: Props) {
  const { t } = useI18n();
  // Esc la chiude, se sopra non c'è una scheda o un menu aperto che deve chiudersi prima
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || hasLayers() || document.querySelector(".select.is-open, .guide-menu-list")) return;
      onClose();
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-legend-btn]")?.focus({ preventScroll: true }));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <aside className="map-legend glass" style={bottom === null ? undefined : { bottom: bottom + 8 }} aria-label={t("Legenda di colori e simboli")}>
      <header className="map-legend-head">
        <span className="eyebrow">{t("Legenda")}</span>
        <button className="icon-btn" onClick={onClose} aria-label={t("Nascondi la legenda")} title={t("Nascondi la legenda")}>
          ×
        </button>
      </header>

      {layer.id !== "forest" && layer.kind !== "categorical" && (
        <div className="map-legend-scale">
          <b>{t(layer.label)}</b>
          <Legend layer={layer} isolate={null} onIsolate={() => {}} opacity={opacity} />
        </div>
      )}
      <ul className="map-legend-list">
        {(layer.id === "forest" || layer.kind === "categorical") && (
          <Row symbol={<i className="legend-hex" style={{ background: layerGradient(layer) }} />}>
            {layer.id === "forest" ? (
              <>
                <b>{t("Bosco reale")}</b>{" "}
                {t(
                  "dalla Carta forestale 2025 (tipi di bosco nella legenda del pannello); le celle schiarite sono le zone di fruttificazione del giorno",
                )}
              </>
            ) : (
              <>
                {t("Cella di circa 0,7 km², colorata secondo la mappa scelta:")} <b>{t(layer.short)}</b>
              </>
            )}
          </Row>
        )}
        <Row
          off={!showZones}
          symbol={
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
              <circle cx="9" cy="9" r="6" fill="#f4f0ff" stroke="#06040d" strokeWidth="2" />
            </svg>
          }
        >
          {t("Zona nota con buone condizioni in quel giorno")}
        </Row>
        <Row
          off={!showZones}
          symbol={
            <svg width="30" height="18" viewBox="0 0 30 18" aria-hidden>
              <circle cx="8" cy="9" r="6" fill="none" stroke="#f4f0ff" strokeWidth="2.4" />
              <circle cx="8" cy="9" r="1.6" fill="#f4f0ff" />
              <circle cx="23" cy="9" r="6" fill="none" stroke="#f4f0ff" strokeWidth="1.1" opacity="0.5" />
              <circle cx="23" cy="9" r="1.6" fill="#f4f0ff" opacity="0.5" />
            </svg>
          }
        >
          {t("Zona nota dei cercatori: anello spesso con fonti affidabili, sottile con una fonte debole")}
        </Row>
        <Row
          off={!showZones}
          symbol={
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
              <circle cx="9" cy="9" r="6" fill="none" stroke="#ff3355" strokeWidth="1.8" />
              <circle cx="9" cy="9" r="1.6" fill="#ff3355" />
            </svg>
          }
        >
          {t("Area dove la raccolta è limitata o vietata")}
        </Row>
        <Row
          off={!showSightings}
          symbol={
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
              <circle cx="9" cy="9" r="7" fill="#6f8dff" opacity="0.22" />
              <circle cx="9" cy="9" r="3.4" fill="#6f8dff" stroke="#0a0f2e" strokeWidth="1" />
            </svg>
          }
        >
          {t("Avvistamento GBIF delle specie spuntate")}
        </Row>
        <Row
          symbol={
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
              <polygon points={HEX} fill="none" stroke="#6f8dff" strokeWidth="4" opacity="0.35" />
              <polygon points={HEX} fill="none" stroke="#fff" strokeWidth="1.6" />
            </svg>
          }
        >
          {t("Cella selezionata: il dettaglio è nel pannello")}
        </Row>
        <Row symbol={<i className="legend-pin" />}>{t("Luogo cercato")}</Row>
        <Row
          symbol={
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden>
              <path d="M1 12 6 6l4 3 7-6" fill="none" stroke="#6f8dff" strokeWidth="5" opacity="0.18" strokeLinecap="round" />
              <path d="M1 12 6 6l4 3 7-6" fill="none" stroke="#bccaff" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
          }
        >
          {t("Confine della regione")}
        </Row>
      </ul>

      <div className="map-legend-sub">{t("Accanto ai nomi dei funghi")}</div>
      <ul className="map-legend-list">
        <Row symbol={<span className="tox-deadly"><SkullIcon size={15} /></span>}>{t("Mortale")}</Row>
        <Row symbol={<span className="tox-psychoactive"><WizardHatIcon size={15} /></span>}>
          {t("Allucinogeno: psilocibina, psilocina, muscimolo")}
        </Row>
        <Row symbol={<span className="tox-toxic"><WarningIcon size={15} /></span>}>{t("Tossico")}</Row>
        <Row symbol={<span className="tox-twin"><TwinsIcon size={16} /></span>}>
          {t("Ha un sosia mortale: passa o tocca il simbolo per il confronto")}
        </Row>
      </ul>
    </aside>
  );
}

function Row({ symbol, off, children }: { symbol: ReactNode; off?: boolean; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <li className={off ? "is-off" : undefined}>
      <span className="map-legend-sym">{symbol}</span>
      <span>
        {children}
        {off && <em> · {t("nascosti")}</em>}
      </span>
    </li>
  );
}
