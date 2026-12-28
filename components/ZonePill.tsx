"use client";

import { useI18n } from "@/lib/i18n";
import type { ZoneState } from "./useZoneWeather";

/** Da vicino, sulla mappa: il meteo preciso della zona sta arrivando, c'è o non è disponibile. */
export default function ZonePill({ state, km, bottom }: { state: ZoneState; km: number; bottom: number }) {
  const { t } = useI18n();
  return (
    <div className="zone-pill-slot" role="status" style={{ bottom: Math.max(bottom, 26) + 8 }}>
      {state !== "off" && (
        <span className={`zone-pill glass is-${state}`}>
          {state === "loading" ? t("Carico il meteo preciso…") : state === "on" ? t("Meteo preciso, ogni {km} km", { km }) : t("Resta il meteo di base")}
        </span>
      )}
    </div>
  );
}
