"use client";

import { useRef } from "react";
import { useI18n } from "@/lib/i18n";
import { SkullIcon } from "./Edibility";
import { useLayer } from "./useLayer";

/** Elenco ufficiale dei centri di controllo micologico delle ASL, con indirizzi e recapiti (Regione Piemonte). */
const CENTRI_URL = "https://www.regione.piemonte.it/web/media/310/download";

/**
 * Avviso a ogni apertura del sito: la mappa non riconosce i funghi, il raccolto va
 * fatto vedere a un micologo. Si chiude con il pulsante, con Esc o toccando fuori.
 */
export default function SafetyNotice({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  useLayer(ref, onClose, { level: 1 });
  return (
    <div className="tour-backdrop" onClick={onClose}>
      <div ref={ref} className="tour-card notice glass" role="dialog" aria-modal="true" aria-labelledby="notice-title" tabIndex={-1} onClick={(e) => e.stopPropagation()}>
        <h2 id="notice-title">{t("Fatti seguire da un micologo")}</h2>
        <p>{t("Fungoscopio stima dove i funghi possono crescere: non riconosce i funghi e non dice se si possono mangiare.")}</p>
        <p>
          {t("Resta in contatto con un")} <b>{t("micologo di fiducia")}</b>
          {t(", oppure rivolgiti ai")} <b>{t("centri di controllo micologico delle ASL")}</b>
          {t(": in Piemonte il controllo del raccolto è gratuito.")}
        </p>
        <a className="notice-link" href={CENTRI_URL} target="_blank" rel="noreferrer">
          {t("Centri di controllo micologico in Piemonte: indirizzi e recapiti →")}
        </a>
        <p className="notice-emergency">
          <SkullIcon size={14} />
          <span>
            {t("Se stai male dopo un pasto di funghi chiama il")} <a href="tel:112">112</a> {t("e conserva avanzi e scarti di pulizia.")}
          </span>
        </p>
        <div className="tour-actions">
          <button className="tour-btn is-primary" onClick={onClose} data-focus>
            {t("Ho capito")}
          </button>
        </div>
      </div>
    </div>
  );
}
