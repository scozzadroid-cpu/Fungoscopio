import type { WeatherPayload } from "./types";

// Ripieghi per il meteo quando Open-Meteo non risponde: l'ultima copia buona (sul server o nel browser),
// riallineata a oggi. Una copia di qualche giorno ha ancora 60 giorni di storico e la previsione dei giorni
// successivi, abbastanza per una mappa indicativa; oltre MAX_AGE_DAYS si mostra solo l'habitat.

const MAX_AGE_DAYS = 5;
/** Oltre questa età la copia si segnala come vecchia anche se è arrivata senza errori (cache del CDN o del service worker). */
const OLD_HOURS = 12;
const STORAGE_KEY = (region: string) => `fungoscopio-weather-${region}`;

/** Data di oggi in Italia (AAAA-MM-GG), uguale sul server e nel browser. */
export function todayInRome(at = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(at);
}

const shortDate = (iso: string) =>
  new Date(iso).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/**
 * Riporta "oggi" sulla data giusta in una copia meteo non recente e la segnala come vecchia.
 * null se la copia è troppo vecchia o non arriva fino a oggi.
 */
export function rebaseToday(w: WeatherPayload, reason?: string): WeatherPayload | null {
  const ageH = (Date.now() - new Date(w.generatedAt).getTime()) / 3.6e6;
  const i = w.dates.indexOf(todayInRome());
  if (i < 0 || !(ageH < MAX_AGE_DAYS * 24)) return null;
  if (i === w.todayIndex && ageH < OLD_HOURS && !reason) return w;
  return { ...w, todayIndex: i, degraded: w.degraded ?? `${reason ?? "Meteo non aggiornato"}: uso la copia del ${shortDate(w.generatedAt)}.` };
}

/** Salva nel browser l'ultimo meteo completo, per quando server e Open-Meteo non rispondono (mai la lettura generica). */
export function saveWeather(region: string, w: WeatherPayload) {
  if (w.degraded || w.quick) return;
  try {
    localStorage.setItem(STORAGE_KEY(region), JSON.stringify(w));
  } catch {}
}

export function savedWeather(region: string): WeatherPayload | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY(region));
    return raw ? (JSON.parse(raw) as WeatherPayload) : null;
  } catch {
    return null;
  }
}
