"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";

/** Prossimo suggerimento da mostrare (si riparte da lì alla visita dopo) o "off" se l'utente li ha spenti. */
const TIPS_KEY = "fungoscopio-tips";

/** Primo suggerimento dopo che la mappa è libera, poi uno ogni tanto, al massimo `MAX_PER_VISIT` per visita. */
const FIRST_MS = 45_000;
const EVERY_MS = 4 * 60_000;
const SHOW_MS = 12_000;
const MAX_PER_VISIT = 3;

export type TipAction = "lookalikes" | "key" | "tests" | "toxic";

interface Tip {
  /** Testo per il telefono (e per tutti se manca `pc`). */
  text: string;
  /** Testo per il computer, dove si clicca invece di toccare. */
  pc?: string;
  /** Solo su computer (tasti) o solo su telefono. */
  only?: "pc" | "mobile";
  action?: { label: string; open: TipAction };
}

/**
 * Suggerimenti a scomparsa: cose utili che il tour non dice o che si
 * dimenticano. In ordine: i primi sono quelli che contano di più per la sicurezza e per usare le schede.
 */
const TIPS: Tip[] = [
  {
    text: "Tocca la foto di una specie per aprire la sua scheda completa: habitat, stagione, sosia e tossicità.",
    pc: "Clicca sulla foto di una specie per aprire la sua scheda completa: habitat, stagione, sosia e tossicità.",
  },
  {
    text: "Prima di raccogliere controlla i falsi amici: molti funghi buoni hanno un sosia tossico, a volte mortale.",
    action: { label: "Apri i falsi amici", open: "lookalikes" },
  },
  {
    text: "Il simbolo giallo dei due funghi accanto a una specie vuol dire sosia mortale: toccalo per vederli a confronto.",
    pc: "Il simbolo giallo dei due funghi accanto a una specie vuol dire sosia mortale: passaci sopra col mouse per vederli a confronto.",
  },
  {
    text: "Tocca un esagono: la scheda della zona spiega il colore, elenca le specie possibili e ti dice dove lasciare l'auto.",
    pc: "Clicca su un esagono: la scheda della zona spiega il colore, elenca le specie possibili e ti dice dove lasciare l'auto.",
  },
  {
    text: "Hai un fungo in mano e non sai cos'è? La chiave passo passo dei falsi amici ti fa le domande giuste.",
    action: { label: "Apri la chiave", open: "key" },
  },
  {
    text: "Nei falsi amici tocca le foto per ingrandirle e guarda le prove in ordine: la prima è la più decisiva.",
    pc: "Nei falsi amici clicca sulle foto per ingrandirle e guarda le prove in ordine: la prima è la più decisiva.",
  },
  {
    text: "Il tasto \"solo\" accanto a una specie o a un gruppo tiene spuntata solo quella e toglie le altre.",
  },
  {
    text: "Nella ricerca puoi incollare anche un link di Google Maps o delle coordinate: la mappa va dritta al punto.",
  },
  {
    text: "Avvicinati a una valle e nel pannello premi \"Meteo di dettaglio in questa zona\": il meteo diventa più fitto, circa ogni 7 km.",
  },
  {
    text: "Nessun test casalingo (aglio, argento, cipolla) riconosce i funghi velenosi. Nel dubbio, portali all'ispettorato micologico.",
    action: { label: "Le prove che funzionano", open: "tests" },
  },
  {
    text: "\"Boschi\" colora la mappa per tipo di bosco: castagneti, faggete, abetine, lariceti…",
  },
  {
    text: "Premi H per vedere solo la mappa, senza pannelli. Ripremi H per farli tornare.",
    only: "pc",
  },
  {
    text: "La linea del tempo mostra anche i giorni passati: utile per capire se ha piovuto abbastanza.",
  },
  {
    text: "Alcuni funghi sono tossici da crudi o se non prebolliti, come il chiodino: nei funghi tossici trovi le sostanze e cosa fanno.",
    action: { label: "Apri i funghi tossici", open: "toxic" },
  },
];

function load(): number | "off" {
  try {
    const v = window.localStorage.getItem(TIPS_KEY);
    if (v === "off") return "off";
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    // senza localStorage si parte dal primo
    return 0;
  }
}

function save(v: number | "off") {
  try {
    window.localStorage.setItem(TIPS_KEY, String(v));
  } catch {}
}

/**
 * Un suggerimento alla volta, sotto la ricerca: compare da solo ogni tanto e sparisce dopo qualche secondo
 * (resta finché ci si passa sopra). Mai mentre è aperto l'avviso, il tour o una scheda (`active` falso):
 * l'attesa riparte da capo quando la mappa torna libera.
 */
export default function Tips({ active, mobile, onAction }: { active: boolean; mobile: boolean; onAction: (a: TipAction) => void }) {
  const { t } = useI18n();
  const [tip, setTip] = useState<Tip | null>(null);
  const [hold, setHold] = useState(false);
  const shown = useRef(0);

  // la prossima comparsa: dopo FIRST_MS la prima volta, poi ogni EVERY_MS, solo a mappa libera
  useEffect(() => {
    if (!active || tip || shown.current >= MAX_PER_VISIT) return;
    const timer = setTimeout(
      () => {
        const from = load();
        if (from === "off") return;
        const list = TIPS.filter((x) => x.only !== (mobile ? "pc" : "mobile"));
        const k = from % list.length;
        save(k + 1);
        shown.current += 1;
        setTip(list[k]);
      },
      shown.current === 0 ? FIRST_MS : EVERY_MS,
    );
    return () => clearTimeout(timer);
  }, [active, tip, mobile]);

  // sparisce da solo, ma non mentre lo si sta leggendo col mouse sopra
  useEffect(() => {
    if (!tip || hold) return;
    const timer = setTimeout(() => setTip(null), SHOW_MS);
    return () => clearTimeout(timer);
  }, [tip, hold]);

  // una scheda o il tour che si aprono lo chiudono subito
  useEffect(() => {
    if (!active) setTip(null);
  }, [active]);

  if (!tip) return null;
  const text = !mobile && tip.pc ? tip.pc : tip.text;
  return (
    <div className="tip-toast glass" role="status" aria-live="polite" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <span className="tip-icon" aria-hidden>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
        </svg>
      </span>
      <div className="tip-body">
        <b>{t("Lo sapevi?")}</b>
        <span>{t(text)}</span>
        <div className="tip-actions">
          {tip.action && (
            <button
              className="tip-go"
              onClick={() => {
                setTip(null);
                onAction(tip.action!.open);
              }}
            >
              {t(tip.action.label)}
            </button>
          )}
          <button
            className="tip-off"
            onClick={() => {
              save("off");
              setTip(null);
            }}
          >
            {t("Non mostrare più")}
          </button>
        </div>
      </div>
      <button className="tip-close" onClick={() => setTip(null)} aria-label={t("Chiudi")}>
        ×
      </button>
    </div>
  );
}
