import { NextResponse } from "next/server";
import { REGIONS, WEATHER_FORECAST_DAYS, type WeatherGrid } from "@/lib/regions";
import type { WeatherPayload } from "@/lib/types";
import { PAST_FIRST_DAY, loadBackupWeather, loadPastWeather, loadQuickWeather, loadWeather } from "@/lib/openmeteo";
import { rebaseToday, todayInRome } from "@/lib/weatherFallback";
import piemonteNodes from "@/data/piemonte/weather-nodes.json";

// Griglia meteo e nodi attivi per regione (generati da scripts/build-region.mjs).
const WEATHER_NODES: Record<string, { grid: WeatherGrid; nodes: number[] }> = {
  piemonte: piemonteNodes,
};

// Niente `dynamic = "force-dynamic"`: equivale a fetchCache "force-no-store" e annullerebbe la
// Data Cache delle chiamate a Open-Meteo. La route è comunque dinamica perché legge request.url.

/** Ultimo meteo completo per regione, finché l'istanza resta calda: si usa se Open-Meteo non risponde. */
const lastGood = new Map<string, WeatherPayload>();

/** Oltre questi tempi non si aspettano più i tentativi su Open-Meteo e si passa alla riserva. */
const QUICK_DEADLINE_MS = 12000;
const PRECISE_DEADLINE_MS = 150000;
/** La riserva resta in cache 10 minuti; poi si serve ancora mentre si riprova, senza far aspettare nessuno. */
const BACKUP_CACHE = "public, s-maxage=600, stale-while-revalidate=1800";

function withDeadline<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Open-Meteo non ha risposto in ${ms / 1000} s`)), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/** Open-Meteo non risponde: l'ultima copia buona, altrimenti le altre fonti; 502 se mancano anche quelle. */
async function fallback(region: string, wn: { grid: WeatherGrid; nodes: number[] }, err: unknown) {
  const kept = lastGood.get(region);
  const stale = kept && rebaseToday(kept, "Open-Meteo non risponde");
  if (stale) return NextResponse.json(stale, { headers: { "Cache-Control": "public, s-maxage=300" } });
  // altre fonti, indipendenti da Open-Meteo
  try {
    const backup = await loadBackupWeather(region, wn.grid, wn.nodes);
    return NextResponse.json(backup, { headers: { "Cache-Control": BACKUP_CACHE } });
  } catch (backupErr) {
    console.error("meteo di riserva (NASA POWER e MET Norway) non disponibile:", backupErr);
  }
  return NextResponse.json(
    { error: "Dati meteo non disponibili", detail: String(err) },
    { status: 502, headers: { "Cache-Control": "no-store" } },
  );
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const region = params.get("region") ?? "piemonte";
  const cfg = REGIONS[region];
  const wn = WEATHER_NODES[region];
  if (!cfg || !wn || wn.nodes.length === 0) {
    return NextResponse.json({ error: `Regione non disponibile: ${region}` }, { status: 404 });
  }
  // ?date=AAAA-MM-GG: simulatore, il meteo osservato intorno a un giorno passato (non cambia più: cache lunga)
  const day = params.get("date");
  if (day) {
    // Date.parse accetta anche il 30 febbraio, che diventa il 2 marzo: la data riletta deve essere la stessa
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(day + "T00:00:00Z") : null;
    const valid = !!parsed && !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day;
    if (!valid || day < PAST_FIRST_DAY || day >= todayInRome()) {
      return NextResponse.json(
        { error: `Giorno non valido: va da ${PAST_FIRST_DAY} a ieri` },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    try {
      const payload = await loadPastWeather(region, wn.grid, wn.nodes, day);
      // un giorno recente non ha ancora tutti i giorni successivi: cambia finché non sono passati
      const complete = payload.dates.length - payload.todayIndex >= WEATHER_FORECAST_DAYS;
      return NextResponse.json(payload, {
        headers: {
          "Cache-Control":
            payload.degraded || !complete ? "public, s-maxage=3600" : "public, s-maxage=604800, stale-while-revalidate=2592000",
        },
      });
    } catch (err) {
      console.error(`meteo del ${day} non disponibile:`, err);
      return NextResponse.json({ error: "Meteo di quel giorno non disponibile" }, { status: 502, headers: { "Cache-Control": "no-store" } });
    }
  }
  // ?quick=1: lettura generica (griglia larga, una richiesta sola), per disegnare subito la mappa; il browser chiede
  // intanto quella precisa e la sostituisce quando arriva
  if (params.get("quick") === "1") {
    try {
      const payload = await withDeadline(loadQuickWeather(region, wn.grid, wn.nodes), QUICK_DEADLINE_MS);
      return NextResponse.json(payload, { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" } });
    } catch (err) {
      console.error("meteo generico non disponibile:", err);
      return fallback(region, wn, err);
    }
  }
  try {
    const payload = await withDeadline(loadWeather(region, wn.grid, wn.nodes), PRECISE_DEADLINE_MS);
    if (!payload.degraded) lastGood.set(region, payload);
    return NextResponse.json(payload, {
      // un meteo di riserva resta in cache poco: appena Open-Meteo torna, si riprende quello completo
      headers: {
        "Cache-Control": payload.degraded
          ? "public, s-maxage=600"
          : "public, s-maxage=3600, stale-while-revalidate=21600, stale-if-error=86400",
      },
    });
  } catch (err) {
    // finisce nei log di Vercel: la risposta 502 da sola non dice che cosa è andato storto
    console.error("meteo non disponibile:", err);
    return fallback(region, wn, err);
  }
}
