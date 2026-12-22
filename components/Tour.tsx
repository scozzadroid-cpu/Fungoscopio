"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Logo from "./Logo";
import { useI18n } from "@/lib/i18n";

/** Ricorda nel browser che il tour è stato visto o saltato. */
export const TOUR_KEY = "fungoscopio-tour";

export function tourSeen() {
  try {
    return window.localStorage.getItem(TOUR_KEY) !== null;
  } catch {
    // senza localStorage (navigazione privata) non si insiste a ogni visita
    return true;
  }
}

function markSeen() {
  try {
    window.localStorage.setItem(TOUR_KEY, "done");
  } catch {}
}

interface Step {
  /** Selettori CSS in ordine di preferenza; nessuno trovato = scheda al centro. */
  target?: string[];
  title: string;
  text: string;
}

const STEPS: Step[] = [
  {
    target: [".place-search"],
    title: "Cerca un posto",
    text: "Scrivi un paese, un monte o una valle, oppure incolla un link di Google Maps: la scheda del luogo ti dice la quota, la zona più promettente nei dintorni e apre Google Maps.",
  },
  {
    target: [".sidebar", ".reopen-btn"],
    title: "Scegli cosa cercare",
    text: "Qui scegli le specie: all'inizio sono quelle di stagione. La «i» apre la scheda della specie, con foto, dove cresce e sosia. Nel pannello aperto trovi anche i filtri per bosco e quota.",
  },
  {
    target: [".day-note", ".sidebar .panel-actions .has-cap"],
    title: "Le condizioni in breve",
    text: "Quanta parte di boschi e prati è favorevole nel giorno scelto, e che cosa la mappa non può sapere. Letta la spiegazione, tocca «Ho capito»: resta solo la prima riga. Il «?» la riapre.",
  },
  {
    target: [".acc-list", ".sidebar .panel-actions .has-cap"],
    title: "Se vuoi approfondire",
    text: "Le zone conosciute, le mappe di pioggia, temperatura, suolo e boschi, i filtri, i giorni passati e i report sono nel pannello, chiusi finché non li apri. Sotto ogni titolo c'è scritto cosa contiene, e le sezioni restano come le lasci.",
  },
  {
    title: "Leggi la mappa",
    text: "Ogni esagono è circa 0,7 km². Il colore è un indice da 0 a 100 e si legge come un semaforo: rosso spento scarso, giallo medio, verde alto. Non è una garanzia. Tocca un esagono per sapere perché è colorato, quali specie ci possono essere e dove lasciare l'auto.",
  },
  {
    target: [".timeline", ".timeline-pill"],
    title: "Scorri i giorni",
    text: "La previsione cambia giorno per giorno: guarda i giorni passati e i prossimi, con la pioggia caduta e l'area favorevole. Il tasto \"Scorri i giorni\" li fa scorrere da soli.",
  },
  {
    target: [".topbar-nav", ".guide-menu-btn"],
    title: "Guide e vista",
    text: "Come cercarli, i falsi amici (confronti, prove sul campo e una chiave passo passo), i funghi tossici e come funziona il modello. Vicino trovi la Legenda di colori e simboli, Boschi (i tipi di bosco), 3D (colonne alte quanto l'indice), lingua e \"Solo mappa\" (tasto H), che nasconde i pannelli.",
  },
  {
    title: "Occhio ai sosia",
    text: "La mappa dice dove cercare, non cosa si può mangiare. Il simbolo giallo dei due funghi segnala un sosia mortale: controlla sempre i falsi amici e, nel dubbio, porta i funghi all'ispettorato micologico. Puoi rivedere questo tour da \"Come funziona\".",
  },
];

type Rect = { top: number; left: number; width: number; height: number };

function findTarget(step: Step): Rect | null {
  for (const sel of step.target ?? []) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return { top: r.top, left: r.left, width: r.width, height: r.height };
  }
  return null;
}

const PAD = 6;
const MARGIN = 12;

/**
 * Tour guidato: al primo avvio chiede se lo si vuole, poi evidenzia una parte dell'interfaccia alla volta.
 * Si salta in ogni momento (Esc, "Salta", clic fuori); `start="steps"` lo fa ripartire senza la domanda.
 */
export default function Tour({ start, onPrepare, onClose }: { start: "ask" | "steps"; onPrepare: () => void; onClose: () => void }) {
  const [step, setStep] = useState<number | null>(start === "steps" ? 0 : null);
  const [rect, setRect] = useState<Rect | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  const cardRef = useRef<HTMLDivElement>(null);
  const cur = step === null ? null : STEPS[step];
  const { t } = useI18n();

  const close = () => {
    markSeen();
    onClose();
  };
  const go = (k: number) => {
    if (k >= STEPS.length) close();
    else setStep(Math.max(0, k));
  };

  useEffect(() => {
    if (step === 0) onPrepare();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step === 0]);

  // i pannelli si spostano (apertura, ridimensionamento, tastiera su telefono): si segue il bersaglio
  useEffect(() => {
    if (!cur) return;
    let raf = 0;
    // diverso da ogni chiave vera, anche da "" (nessun bersaglio): così un passo senza bersaglio toglie il riquadro del passo prima
    let last: string | null = null;
    const tick = () => {
      const r = findTarget(cur);
      const key = r ? `${r.top}|${r.left}|${r.width}|${r.height}` : "";
      if (key !== last) {
        last = key;
        setRect(r);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [cur]);

  useLayoutEffect(() => {
    const el = cardRef.current;
    if (el) setBox({ w: el.offsetWidth, h: el.offsetHeight });
  }, [step, rect]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (step !== null && (e.key === "ArrowRight" || e.key === "Enter")) go(step + 1);
      else if (step !== null && e.key === "ArrowLeft") go(step - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (step === null)
    return (
      <div className="tour-backdrop" onClick={close}>
        <div className="tour-card tour-ask glass" role="dialog" aria-modal="true" aria-labelledby="tour-ask-title" onClick={(e) => e.stopPropagation()}>
          <div className="tour-logo">
            <Logo size={54} />
          </div>
          <div className="eyebrow">{t("Benvenuto su Fungoscopio")}</div>
          <h2 id="tour-ask-title">{t("Vuoi un giro veloce?")}</h2>
          <p>{t("In otto passi ti mostro come cercare un posto, scegliere le specie e leggere la previsione. Meno di un minuto.")}</p>
          <div className="tour-actions">
            <button className="tour-btn" onClick={close}>
              {t("No grazie")}
            </button>
            <button className="tour-btn is-primary" onClick={() => setStep(0)} autoFocus>
              {t("Mostrami")}
            </button>
          </div>
        </div>
      </div>
    );

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const hole = rect && { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 };

  // la scheda va accanto al bersaglio se è alto (pannello laterale), altrimenti sopra o sotto; sempre dentro lo schermo
  let pos: React.CSSProperties;
  if (!hole) pos = { top: (vh - box.h) / 2, left: (vw - box.w) / 2 };
  else {
    const clampX = (x: number) => Math.min(Math.max(MARGIN, x), vw - box.w - MARGIN);
    const clampY = (y: number) => Math.min(Math.max(MARGIN, y), vh - box.h - MARGIN);
    const right = hole.left + hole.width + MARGIN;
    const left = hole.left - box.w - MARGIN;
    const below = hole.top + hole.height + MARGIN;
    const above = hole.top - box.h - MARGIN;
    if (hole.height > vh * 0.45 && right + box.w <= vw - MARGIN) pos = { top: clampY(hole.top), left: right };
    else if (hole.height > vh * 0.45 && left >= MARGIN) pos = { top: clampY(hole.top), left };
    else if (below + box.h <= vh - MARGIN) pos = { top: below, left: clampX(hole.left) };
    else if (above >= MARGIN) pos = { top: above, left: clampX(hole.left) };
    else pos = { top: vh - box.h - MARGIN, left: clampX(hole.left) };
  }

  return (
    <div className="tour-layer" onClick={close}>
      {hole ? <div className="tour-hole" style={hole} /> : <div className="tour-dim" />}
      <div
        ref={cardRef}
        className="tour-card tour-step glass"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-step-title"
        style={{ ...pos, visibility: box.w ? "visible" : "hidden" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tour-step-head">
          <span className="eyebrow">{t("{n} di {m}", { n: step + 1, m: STEPS.length })}</span>
          <button className="tour-skip" onClick={close}>
            {t("Salta")}
          </button>
        </div>
        <h2 id="tour-step-title">{t(cur!.title)}</h2>
        <p>{t(cur!.text)}</p>
        <div className="tour-actions">
          <div className="tour-dots" aria-hidden>
            {STEPS.map((_, k) => (
              <i key={k} className={k === step ? "is-on" : ""} />
            ))}
          </div>
          {step > 0 && (
            <button className="tour-btn" onClick={() => go(step - 1)}>
              {t("Indietro")}
            </button>
          )}
          <button className="tour-btn is-primary" onClick={() => go(step + 1)} autoFocus>
            {step === STEPS.length - 1 ? t("Fine") : t("Avanti")}
          </button>
        </div>
      </div>
    </div>
  );
}
