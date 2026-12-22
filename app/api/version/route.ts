/** La versione pubblicata: la pagina la confronta con la sua per accorgersi di essere vecchia (`useFreshVersion`). */
export const dynamic = "force-static";

export function GET() {
  return Response.json({ build: process.env.NEXT_PUBLIC_BUILD }, { headers: { "Cache-Control": "no-cache" } });
}
