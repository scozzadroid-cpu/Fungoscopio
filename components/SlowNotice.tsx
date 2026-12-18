"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

/** Dopo quanto un'attesa è abbastanza lunga da spiegarla. */
export const SLOW_MS = 6000;

/** Vero quando `busy` resta vero per più di `ms` di fila. */
export function useSlow(busy: boolean, ms = SLOW_MS) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) {
      setSlow(false);
      return;
    }
    const t = setTimeout(() => setSlow(true), ms);
    return () => clearTimeout(t);
  }, [busy, ms]);
  return slow;
}

/**
 * Avviso di attesa: se meteo o previsione tardano, dice cosa sta succedendo e che
 * l'app non è bloccata. Per i dati dei boschi lo stesso avviso sta nella schermata di caricamento.
 */
export default function SlowNotice({ phase, speciesCount }: { phase: "weather" | "forecast"; speciesCount: number }) {
  const { t } = useI18n();
  const [title, text] =
    phase === "weather"
      ? [
          t("Il meteo tarda ad arrivare"),
          t("Il servizio meteo risponde lentamente, riprovo da solo. Intanto la mappa mostra l'habitat; la previsione arriva con i dati."),
        ]
      : [
          t("Calcolo la previsione…"),
          speciesCount > 1
            ? t("Con {n} specie servono alcuni secondi in più. Per fare prima, scegline meno.", { n: speciesCount })
            : t("Su questo dispositivo ci vuole qualche secondo in più."),
        ];
  return (
    <div className="slow-notice glass" role="status" aria-live="polite">
      <span className="slow-spinner" aria-hidden />
      <div>
        <b>{title}</b>
        <span>{text}</span>
      </div>
    </div>
  );
}
