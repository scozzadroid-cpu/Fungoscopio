"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** L'evento catturato dallo script in app/layout.tsx, anche se è arrivato prima che il pulsante fosse montato. */
type InstallWindow = Window & { __installPrompt?: BeforeInstallPromptEvent | null };

/**
 * Installa Fungoscopio come app: su Android/Chrome usa il prompt nativo,
 * su iPhone (dove il prompt non esiste) spiega come aggiungerla alla Home.
 */
export default function InstallButton() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);
  const [help, setHelp] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    const w = window as InstallWindow;
    if (w.__installPrompt) setPrompt(w.__installPrompt);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      w.__installPrompt = e as BeforeInstallPromptEvent;
      setPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      w.__installPrompt = null;
      setInstalled(true);
      setPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  if (prompt) {
    return (
      <button
        className="install-btn"
        onClick={async () => {
          // un evento si usa una volta sola: se l'utente rifiuta, Chrome ne manda un altro più avanti
          (window as InstallWindow).__installPrompt = null;
          setPrompt(null);
          await prompt.prompt();
          await prompt.userChoice;
        }}
      >
        <DownloadIcon /> {t("Installa l'app")}
      </button>
    );
  }

  return (
    <div className="install">
      <button className="install-btn is-ghost" onClick={() => setHelp((h) => !h)} aria-expanded={help}>
        <DownloadIcon /> {t("Installa sul telefono")}
      </button>
      {help && (
        <p className="install-help">
          {ios ? (
            <>
              {t("Su iPhone apri il sito in Safari, tocca")} <b>{t("Condividi")}</b> {t("e poi")} <b>{t("Aggiungi alla schermata Home")}</b>.
            </>
          ) : (
            <>
              {t("Su Android apri il sito in Chrome, tocca il menu")} <b>⋮</b> {t("e poi")} <b>{t("Installa app")}</b> {t("(o")}{" "}
              <b>{t("Aggiungi a schermata Home")}</b>
              {t(").")}
            </>
          )}{" "}
          {t("L'app ricorda i dati e le mappe già viste, utile dove il segnale è scarso.")}
        </p>
      )}
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
      <path d="M8 2v8m0 0 3-3m-3 3L5 7M3 12.5h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
