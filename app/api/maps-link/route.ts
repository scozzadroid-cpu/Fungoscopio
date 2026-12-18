import { NextResponse } from "next/server";
import { SHORT_MAPS_LINK } from "@/lib/places";

/** Dove può portare un rimando: Google Maps, i suoi link corti e la pagina del consenso. Niente altri siti. */
const ALLOWED = /^https:\/\/(?:(?:www|maps|consent)\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl)\//;
const MAX_HOPS = 4;
const TIMEOUT_MS = 8000;

/**
 * Apre un link corto di Google Maps (maps.app.goo.gl) e restituisce il link lungo a cui rimanda, che contiene le
 * coordinate. Il browser non può farlo da solo: la risposta di Google non ha le intestazioni CORS.
 */
export async function GET(request: Request) {
  const link = (new URL(request.url).searchParams.get("u") ?? "").trim().replace(/^http:/, "https:");
  if (!SHORT_MAPS_LINK.test(link)) return NextResponse.json({ error: "Non è un link corto di Google Maps" }, { status: 400 });

  let url = link;
  for (let hop = 0; hop < MAX_HOPS && /goo\.gl\//.test(url); hop++) {
    let res: Response;
    try {
      res = await fetch(url, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch {
      return NextResponse.json({ error: "Google Maps non risponde" }, { status: 502 });
    }
    const location = res.headers.get("location");
    if (res.status < 300 || res.status >= 400 || !location) break;
    const next = new URL(location, url).href;
    if (!ALLOWED.test(next)) break;
    url = next;
  }
  if (url === link) return NextResponse.json({ error: "Link scaduto o non valido" }, { status: 404 });
  // lo stesso link corto porta sempre allo stesso posto
  return NextResponse.json({ url }, { headers: { "Cache-Control": "public, s-maxage=86400" } });
}
