import type { TestId } from "@/lib/fieldtests";

/** Disegni a tratto, 16×16, uno per prova: si colorano con `currentColor`. */
const PATHS: Record<TestId, string[]> = {
  // estrarre il fungo intero: gambo, sacco della volva e linea del terreno
  base: ["M6.6 2.5v6.2M9.4 2.5v6.2", "M5 8.4c0 2.6 1.3 4 3 4s3-1.4 3-4", "M1.5 10.2h3M11.5 10.2h3", "M3 13.8h10"],
  // sotto il cappello: il cappello visto di lato con le lamelle
  sotto: ["M1.8 8.2C2.4 4.6 5 2.6 8 2.6s5.6 2 6.2 5.6Z", "M4 8.2l1.6 2.2M6.6 8.2l.6 2.6M9.4 8.2l-.6 2.6M12 8.2l-1.6 2.2", "M7 10.8v3h2v-3"],
  // sporata: il cappello posato e la polvere delle spore sotto
  sporata: ["M2.2 7.4C2.8 4.2 5.2 2.4 8 2.4s5.2 1.8 5.8 5Z", "M4.2 9.6h.01M6.4 10.4h.01M8.8 9.8h.01M11.2 10.6h.01M5.4 12h.01M8 12.4h.01M10.4 12.2h.01", "M1.6 14h12.8"],
  // taglio e viraggio: la lama
  taglio: ["M2 13.6 11.4 4.2a1.8 1.8 0 0 1 2.6 2.6L6 14.8H2Z", "M9.6 6 12 8.4"],
  latte: ["M8 1.8C6 4.8 4 7.2 4 9.8a4 4 0 0 0 8 0c0-2.6-2-5-4-8Z", "M6.2 10.4a1.9 1.9 0 0 0 1.8 1.8"],
  // odore: tre volute che salgono
  odore: ["M4.4 14c-1.2-1.6 1.2-2.6 0-4.4S5.6 6.8 4.4 5", "M8 14c-1.2-1.6 1.2-2.6 0-4.4S9.2 6.8 8 5", "M11.6 14c-1.2-1.6 1.2-2.6 0-4.4s1.2-2.8 0-4.6", "M3.6 2.6h1.6M7.2 1.8h1.6M10.8 2.6h1.6"],
  // assaggio: la punta della lingua
  sapore: ["M2.4 5.4h11.2", "M3.6 5.4v3a4.4 4.4 0 0 0 8.8 0v-3", "M8 5.4v4.2"],
  // tocco e consistenza: il gambo che si torce
  tocco: ["M6.4 2v12M9.6 2v12", "M4 5.2c1.6-1.4 6.4-1.4 8 0", "M4 10.8c1.6 1.4 6.4 1.4 8 0", "M10.8 3.4 12 5.2l-2 .4M5.2 12.6 4 10.8l2-.4"],
  // sezione: il fungo tagliato per il lungo
  sezione: ["M2.4 7.2C3 4.2 5.2 2.4 8 2.4s5 1.8 5.6 4.8Z", "M6 7.2v6.6h4V7.2", "M8 1.4v13.4", "M8 4.2h.01M8 10.4h.01"],
  anello: ["M6.8 1.8v12.4M9.2 1.8v12.4", "M4.4 5.4h7.2l-1.2 2.4H5.6Z"],
  // gambo: il reticolo
  gambo: ["M5.8 1.8c-.8 4-.8 8.4 0 12.4h4.4c.8-4 .8-8.4 0-12.4Z", "M5.6 5l4.8 2.4M5.4 8.2l5.2 2.6M10.4 5 5.6 7.4M10.6 8.2l-5.2 2.6"],
  // cappello: verruche o placche sulla superficie
  cappello: ["M1.6 10.4C2.2 5.6 4.8 3 8 3s5.8 2.6 6.4 7.4Z", "M5.4 6.6h.01M8 5.4h.01M10.6 6.6h.01M6.6 8.6h.01M9.4 8.6h.01", "M7 10.4v3.4h2v-3.4"],
  // taglia: il righello
  taglia: ["M1.6 10.8 10.8 1.6l3.6 3.6-9.2 9.2Z", "M4.4 8l1.4 1.4M6.4 6l2 2M8.4 4l1.4 1.4"],
  // crescita: un ceppo con i funghi
  crescita: ["M2.6 14V9.6c0-.8 2.4-1.4 5.4-1.4s5.4.6 5.4 1.4V14", "M2.6 9.6c0 .8 2.4 1.4 5.4 1.4s5.4-.6 5.4-1.4", "M5 8.2V6.4M4 6.4a1.4 1.4 0 0 1 2.4-1", "M10.4 8.2V5.6M9.2 5.6a1.6 1.6 0 0 1 3.2 0Z"],
  stagione: ["M2.4 3.6h11.2v10.6H2.4Z", "M2.4 6.6h11.2", "M5.2 2v3M10.8 2v3", "M5 9.2h.01M8 9.2h.01M11 9.2h.01M5 11.8h.01M8 11.8h.01"],
  // reagente: la boccetta col contagocce
  reagente: ["M6.4 1.8h3.2M7 1.8v3.4L3.2 12.4A1.2 1.2 0 0 0 4.3 14h7.4a1.2 1.2 0 0 0 1.1-1.6L9 5.2V1.8", "M4.6 10h6.8"],
  microscopio: ["M6.6 2.2 9 1l2.6 5.2-2.4 1.2Z", "M8.4 7.4 6.6 9", "M3 14.2h10", "M9.4 14.2a4.4 4.4 0 0 0 2.2-6.4", "M6 11.4h3.4"],
};

export default function TestIcon({ test, size = 16 }: { test: TestId; size?: number }) {
  return (
    <svg
      className="test-icon"
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {PATHS[test].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
