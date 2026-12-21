import { NextResponse } from "next/server";
import { REGIONS, type WeatherGrid } from "@/lib/regions";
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
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day));
    if (!valid || day < PAST_FIRST_DAY || day >= todayInRome()) {
      return NextResponse.json(
        { error: `Giorno non valido: va da ${PAST_FIRST_DAY} a ieri` },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
    try {
      const payload = await loadPastWeather(region, wn.grid, wn.nodes, day);
      return NextResponse.json(payload, {
        headers: { "Cache-Control": payload.degraded ? "public, s-maxage=3600" : "public, s-maxage=604800, stale-while-revalidate=2592000" },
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
      const payload = await loadQuickWeather(region, wn.grid, wn.nodes);
      return NextResponse.json(payload, { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" } });
    } catch (err) {
      console.error("meteo generico non disponibile:", err);
      return NextResponse.json({ error: "Meteo generico non disponibile" }, { status: 502, headers: { "Cache-Control": "no-store" } });
    }
  }
  try {
    const payload = await loadWeather(region, wn.grid, wn.nodes);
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
    const kept = lastGood.get(region);
    const stale = kept && rebaseToday(kept, "Open-Meteo non risponde");
    if (stale) return NextResponse.json(stale, { headers: { "Cache-Control": "public, s-maxage=300" } });
    // altre fonti, indipendenti da Open-Meteo
    try {
      const backup = await loadBackupWeather(region, wn.grid, wn.nodes);
      return NextResponse.json(backup, { headers: { "Cache-Control": "public, s-maxage=600" } });
    } catch (backupErr) {
      console.error("meteo di riserva (NASA POWER e MET Norway) non disponibile:", backupErr);
    }
    return NextResponse.json(
      { error: "Dati meteo non disponibili", detail: String(err) },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
