/** Griglia regolare dei punti meteo (definita in scripts/regions/<regione>.mjs). */
export interface WeatherGrid {
  lat0: number;
  lon0: number;
  step: number;
  nlat: number;
  nlon: number;
}

export interface RegionConfig {
  id: string;
  name: string;
  available: boolean;
  /** [ovest, sud, est, nord] */
  bbox: [number, number, number, number];
  center: [number, number];
  zoom: number;
}

export const REGIONS: Record<string, RegionConfig> = {
  piemonte: {
    id: "piemonte",
    name: "Piemonte",
    available: true,
    bbox: [6.62, 44.05, 9.22, 46.47],
    center: [7.92, 45.08],
    zoom: 7.3,
  },
  italia: {
    id: "italia",
    name: "Italia",
    available: false,
    bbox: [6.6, 36.6, 18.6, 47.1],
    center: [12.5, 42.2],
    zoom: 5.4,
  },
};

export const DEFAULT_REGION = "piemonte";

/** Giorni di storico meteo richiesti: servono ~40 giorni (pioggia di fondo più lunga) prima del primo giorno mostrato. */
export const WEATHER_PAST_DAYS = 60;
export const WEATHER_FORECAST_DAYS = 8;
/** Finestra del cursore temporale, in giorni rispetto a oggi. */
export const TIMELINE_FROM = -14;
export const TIMELINE_TO = 7;
