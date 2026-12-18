"use client";

import { useEffect, useState } from "react";
import { directionsUrl, googleMapsUrl, nearestCarSpots, type CarSpot } from "@/lib/places";
import { useI18n } from "@/lib/i18n";
import MapsLink from "./MapsLink";

/** Il bordo strada vince sul parcheggio solo se fa risparmiare almeno 400 m a piedi. */
const ROAD_GAIN = 400;

type Spots = { parking: CarSpot | null; road: CarSpot | null };

/**
 * Come arrivare al punto: in auto al parcheggio pubblico più vicino, o al bordo della strada se è molto più vicino
 * (ci si ferma in una piazzola), poi a piedi fino al punto esatto. Dati di OpenStreetMap, distanze in linea d'aria.
 */
export default function CarAccess({ region, lat, lon, exact }: { region: string; lat: number; lon: number; exact: boolean }) {
  const { t, loc } = useI18n();
  const key = `${lat.toFixed(5)},${lon.toFixed(5)}`;
  const [found, setFound] = useState<{ key: string; spots: Spots | null } | null>(null);
  const dist = (m: number) =>
    m < 1000
      ? t("{n} m", { n: Math.max(10, Math.round(m / 10) * 10) })
      : t("{n} km", { n: (m / 1000).toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) });

  useEffect(() => {
    const ctrl = new AbortController();
    nearestCarSpots(region, { lat, lon }, ctrl.signal)
      .then((spots) => setFound({ key, spots }))
      .catch((e) => {
        if ((e as Error).name !== "AbortError") setFound({ key, spots: null });
      });
    return () => ctrl.abort();
  }, [region, key, lat, lon]);

  // risposta di un punto toccato prima: non vale per questo
  const cur = found?.key === key ? found : null;
  const { parking, road } = cur?.spots ?? { parking: null, road: null };
  const useRoad = !!road && (!parking || road.distance + ROAD_GAIN < parking.distance);
  const car = useRoad ? road : parking;
  const point = { lat, lon };
  const where = useRoad ? t("al bordo strada") : parking?.layby ? t("alla piazzola") : t("al parcheggio");

  return (
    <div className="car-access">
      {car ? (
        <MapsLink variant="full" href={directionsUrl(car, "driving")} label={t("In auto {dove}, a {d} dal punto", { dove: where, d: dist(car.distance) })} />
      ) : (
        <p className="car-access-note">
          {!cur
            ? t("Cerco dove lasciare l'auto…")
            : !cur.spots
              ? t("Parcheggi e strade non disponibili: controlla la connessione.")
              : t("Nessun parcheggio né strada entro 3 km dal punto.")}
        </p>
      )}
      <div className="car-access-row">
        <MapsLink variant="small" href={directionsUrl(point, "walking", car ?? undefined)} label={t("A piedi al punto")} />
        <MapsLink variant="small" href={googleMapsUrl(key)} label={exact ? t("Punto esatto") : t("Centro della zona")} />
      </div>
      {car && (
        <p className="car-access-note">
          {useRoad ? (
            <>
              {t("Fermati in una piazzola senza bloccare la strada")}
              {parking && (
                <>
                  {t(", oppure al")}{" "}
                  <a href={directionsUrl(parking, "driving")} target="_blank" rel="noreferrer">
                    {t("parcheggio a {d}", { d: dist(parking.distance) })}
                  </a>
                </>
              )}
              .
            </>
          ) : (
            <>
              {parking?.layby ? t("Sosta lungo la strada") : t("Parcheggio")}
              {parking?.fee ? t(", a pagamento") : ""}.
            </>
          )}{" "}
          {t("Distanze in linea d'aria, da OpenStreetMap.")}
        </p>
      )}
    </div>
  );
}
