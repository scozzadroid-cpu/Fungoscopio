import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Exo_2, JetBrains_Mono, Orbitron } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";
import "./globals.css";

// testo: Exo 2 (leggibile anche piccolo); titoli ed etichette: Chakra Petch; marchio: Orbitron; numeri: JetBrains Mono
const ui = Exo_2({ subsets: ["latin"], variable: "--font-ui", display: "swap" });
const display = Chakra_Petch({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display", display: "swap" });
const brand = Orbitron({ subsets: ["latin"], variable: "--font-brand", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Fungoscopio · Previsioni per i funghi in Piemonte",
  description:
    "Mappa delle zone dove possono crescere porcini, giallarelle, spugnole, pioppini e altri funghi: incrocia boschi e pascoli, pH del suolo, quota, perturbazioni e temperature.",
  applicationName: "Fungoscopio",
  icons: { icon: "/icon.svg", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Fungoscopio", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#06040d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${ui.variable} ${display.variable} ${brand.variable} ${mono.variable}`}>
      <body>
        {/* Chrome annuncia una volta sola che l'app è installabile, spesso prima che React sia pronto o che il menu col pulsante
            sia aperto: l'evento si conserva qui e InstallButton lo raccoglie quando compare */}
        <Script id="install-prompt" strategy="beforeInteractive">
          {`addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__installPrompt=e});addEventListener("appinstalled",function(){window.__installPrompt=null})`}
        </Script>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
