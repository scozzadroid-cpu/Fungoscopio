import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fungoscopio · previsioni per i funghi",
    short_name: "Fungoscopio",
    description: "Dove possono crescere porcini, giallarelle, spugnole, pioppini e altri funghi: boschi, suolo, quota e meteo incrociati su una mappa.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#06040d",
    theme_color: "#06040d",
    lang: "it",
    categories: ["navigation", "weather", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
