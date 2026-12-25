"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { TwinsIcon } from "./Edibility";
import { Eye, EyeOff } from "./Sidebar";
import { useIsMobile } from "./useIsMobile";
import { useCallout } from "./useCallout";
import { LANGS, nextLang, useI18n } from "@/lib/i18n";

export type Guide = "tips" | "lookalikes" | "toxic" | "about";

interface Props {
  focus: boolean;
  onFocus: () => void;
  onGuide: (g: Guide) => void;
  /** Legenda dei simboli visibile. */
  legend: boolean;
  onLegend: () => void;
  /** Carta dei boschi accesa. */
  forest: boolean;
  onForest: () => void;
  /** Colonne 3D: ogni cella alta quanto il suo valore. */
  columns: boolean;
  onColumns: () => void;
  /** Su telefono: spazio occupato in basso dalla linea del tempo, che la colonna di pulsanti non deve coprire. */
  timelineTop: number;
}

/** Passo della colonna di pulsanti del telefono, in px (44 più 4 di spazio). */
const SIDE_STEP = 48;

/** `short`: il nome piccolo sotto l'icona quando l'etichetta intera non entra nella barra. */
const GUIDES: { id: Guide; label: string; short: string; more?: string; icon: ReactNode }[] = [
  { id: "tips", label: "Come cercarli", short: "Cercarli", icon: <BasketIcon /> },
  { id: "lookalikes", label: "Falsi amici", short: "Falsi amici", icon: <TwinsIcon /> },
  { id: "toxic", label: "Funghi tossici", short: "Tossici", icon: <PoisonIcon /> },
  { id: "about", label: "Come funziona", short: "Info", more: " · fonti · regole", icon: <InfoIcon /> },
];

/**
 * Barra in cima alla mappa con le guide e "solo mappa": le etichette si accorciano quando manca spazio e,
 * quando non entrano più, sotto l'icona resta il nome piccolo (.cap).
 * Su telefono "solo mappa" e le guide diventano pulsanti nella colonna dei controlli della mappa; la legenda ha il suo
 * pulsante sopra la linea del tempo (LegendPill).
 */
export default function Toolbar({ focus, onFocus, onGuide, legend, onLegend, forest, onForest, columns, onColumns, timelineTop }: Props) {
  const mobile = useIsMobile();
  const full = useFullscreen();
  const { t, lang, setLang } = useI18n();
  const cur = LANGS.find((l) => l.id === lang)!;
  const next = LANGS.find((l) => l.id === nextLang(lang))!;
  const langProps = {
    onClick: () => setLang(next.id),
    title: `${t("Cambia lingua")}: ${cur.name} → ${next.name}`,
    "aria-label": `${t("Lingua")}: ${cur.name}`,
  };
  const forestProps = {
    onClick: onForest,
    "aria-pressed": forest,
    title: forest ? t("Torna alla mappa di prima") : t("Tipi di bosco: castagno, faggio, querce, abeti, larici…"),
    "aria-label": t("Tipi di bosco"),
  };
  const columnsProps = {
    onClick: onColumns,
    "aria-pressed": columns,
    title: columns ? t("Torna alla mappa piatta") : t("Colonne 3D: ogni cella è alta quanto il suo valore"),
    "aria-label": t("Colonne 3D"),
  };
  const fullProps = {
    onClick: full.toggle,
    "aria-pressed": full.active,
    title: full.active ? t("Esci dallo schermo intero") : t("Schermo intero"),
    "aria-label": t("Schermo intero"),
  };
  const focusProps = {
    onClick: onFocus,
    title: focus ? t("Mostra i pannelli (H)") : t("Nascondi tutti i pannelli (H)"),
    "aria-label": focus ? t("Mostra i pannelli") : t("Nascondi tutti i pannelli"),
  };

  // posti liberi sotto "Boschi" e sopra la linea del tempo: quando non bastano sparisce "Schermo", poi lingua e 3D
  // passano nel menu delle guide
  const forestRef = useRef<HTMLButtonElement>(null);
  const [free, setFree] = useState(3);
  useLayoutEffect(() => {
    if (!mobile || focus) return;
    const measure = () => {
      const el = forestRef.current;
      if (el?.offsetHeight) setFree(Math.floor((window.innerHeight - timelineTop - 6 - el.getBoundingClientRect().bottom) / SIDE_STEP));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [mobile, focus, timelineTop]);
  const showColumns = free >= 1;
  const showLang = focus || free >= 2;
  const showFull = full.supported && free >= 3;

  // su telefono ogni pulsante ha un nome piccolissimo sotto l'icona (.cap); su computer il nome sta nella barra
  if (mobile)
    return (
      <>
        <button className={`focus-btn glass${focus ? " is-on" : ""}`} {...focusProps}>
          {focus ? <Eye /> : <EyeOff />}
          <span className="cap">{focus ? t("Pannelli") : t("Mappa")}</span>
        </button>
        {!focus && (
          <GuideMenu
            onGuide={onGuide}
            extra={[
              ...(showColumns ? [] : [{ id: "columns", icon: <ColumnsIcon />, label: columns ? t("Torna alla mappa piatta") : t("Colonne 3D"), run: onColumns }]),
              ...(showLang ? [] : [{ id: "lang", icon: <span className="lang-code">{cur.code}</span>, label: `${t("Cambia lingua")}: ${next.name}`, run: langProps.onClick }]),
            ]}
          />
        )}
        {!focus && (
          <button ref={forestRef} className={`side-btn is-forest glass${forest ? " is-on" : ""}`} {...forestProps}>
            <TreeIcon />
            <span className="cap">{t("Boschi")}</span>
          </button>
        )}
        {!focus && showColumns && (
          <button className={`side-btn is-columns glass${columns ? " is-on" : ""}`} {...columnsProps}>
            <ColumnsIcon />
            <span className="cap">3D</span>
          </button>
        )}
        {!focus && showFull && (
          <button className={`side-btn is-full glass${full.active ? " is-on" : ""}`} {...fullProps}>
            {full.active ? <ShrinkIcon /> : <ExpandIcon />}
            <span className="cap">{full.active ? t("Esci") : t("Schermo")}</span>
          </button>
        )}
        {showLang && (
          <button className={`side-btn is-lang glass${showFull ? "" : " is-up"}`} {...langProps}>
            <span className="lang-code">{cur.code}</span>
            <span className="cap">{t("Lingua")}</span>
          </button>
        )}
      </>
    );

  return (
    <div className="topbar">
      <nav className="topbar-nav glass" aria-label={t("Guide e vista")}>
        {!focus && (
          <>
            {GUIDES.map((g) => (
              <button key={g.id} className="topbar-btn" onClick={() => onGuide(g.id)} title={t(g.label) + (g.more ? t(g.more) : "")} aria-label={t(g.label) + (g.more ? t(g.more) : "")}>
                {g.icon}
                <span className="topbar-label">
                  {t(g.label)}
                  {g.more && <span className="topbar-more">{t(g.more)}</span>}
                </span>
                <span className="cap">{t(g.short)}</span>
              </button>
            ))}
            <i className="topbar-sep" aria-hidden />
            <button
              data-legend-btn
              className={`topbar-btn is-view${legend ? " is-on" : ""}`}
              onClick={onLegend}
              aria-expanded={legend}
              title={legend ? t("Nascondi la legenda") : t("Mostra la legenda di colori e simboli")}
              aria-label={t("Legenda di colori e simboli")}
            >
              <LegendIcon />
              <span className="topbar-label">{t("Legenda")}</span>
              <span className="cap">{t("Legenda")}</span>
            </button>
            <button className={`topbar-btn is-view is-labelled is-forest${forest ? " is-on" : ""}`} {...forestProps}>
              <TreeIcon />
              <span className="topbar-label">{t("Boschi")}</span>
              <span className="cap">{t("Boschi")}</span>
            </button>
            <button className={`topbar-btn is-view is-labelled is-columns${columns ? " is-on" : ""}`} {...columnsProps}>
              <ColumnsIcon />
              <span className="topbar-label">{t("Colonne 3D")}</span>
              <span className="cap">3D</span>
            </button>
            {full.supported && (
              <button className={`topbar-btn is-view${full.active ? " is-on" : ""}`} {...fullProps}>
                {full.active ? <ShrinkIcon /> : <ExpandIcon />}
                <span className="topbar-label">{full.active ? t("Esci") : t("Schermo intero")}</span>
                <span className="cap">{full.active ? t("Esci") : t("Schermo")}</span>
              </button>
            )}
          </>
        )}
        <button className="topbar-btn is-view is-lang" {...langProps}>
          <span className="lang-code">{cur.code}</span>
          <span className="topbar-label">
            {t("Lingua")}: {cur.name}
          </span>
          <span className="cap">{t("Lingua")}</span>
        </button>
        <button className={`topbar-btn is-view${focus ? " is-on" : ""}`} {...focusProps}>
          {focus ? <Eye /> : <EyeOff />}
          <span className="topbar-label">{focus ? t("Mostra pannelli") : t("Solo mappa")}</span>
          <span className="cap">{focus ? t("Pannelli") : t("Mappa")}</span>
        </button>
      </nav>
    </div>
  );
}

/** `extra`: i comandi che su uno schermo basso non entrano nella colonna. */
function GuideMenu({ onGuide, extra }: { onGuide: (g: Guide) => void; extra: { id: string; icon: ReactNode; label: string; run: () => void }[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  // il pulsante pulsa piano finché non lo si apre la prima volta
  const [calling, called] = useCallout("fungoscopio-guide-seen");
  const toggle = () => {
    setOpen((o) => !o);
    called();
  };
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const items = () => [...(rootRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const onKey = (e: KeyboardEvent) => {
      const list = items();
      const at = list.indexOf(document.activeElement as HTMLElement);
      const to = { ArrowDown: (at + 1) % list.length, ArrowUp: (at - 1 + list.length) % list.length, Home: 0, End: list.length - 1 }[e.key];
      if (to !== undefined) {
        e.preventDefault();
        list[to]?.focus();
      } else if (e.key === "Escape") {
        setOpen(false);
        rootRef.current?.querySelector<HTMLElement>(".guide-menu-btn")?.focus();
      } else if (e.key === "Tab") setOpen(false);
    };
    items()[0]?.focus({ preventScroll: true });
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="guide-menu" ref={rootRef}>
      <button
        className={`guide-menu-btn glass${open ? " is-on" : ""}${calling ? " is-calling" : ""}`}
        onClick={toggle}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={t("Guide: come cercarli, falsi amici, funghi tossici, come funziona")}
      >
        <BookIcon />
        <span className="cap">{t("Guide")}</span>
      </button>
      {open && (
        <div className="guide-menu-list glass" role="menu">
          {GUIDES.map((g) => (
            <button
              key={g.id}
              role="menuitem"
              className="guide-menu-item"
              onClick={() => {
                setOpen(false);
                // la voce sparisce col menu: chiusa la guida, il fuoco torna al pulsante che la apre
                rootRef.current?.querySelector<HTMLElement>(".guide-menu-btn")?.focus();
                onGuide(g.id);
              }}
            >
              {g.icon}
              <span>
                {t(g.label)}
                {g.more && <span className="topbar-more">{t(g.more)}</span>}
              </span>
            </button>
          ))}
          {extra.map((x) => (
            <button
              key={x.id}
              role="menuitem"
              className="guide-menu-item"
              onClick={() => {
                setOpen(false);
                rootRef.current?.querySelector<HTMLElement>(".guide-menu-btn")?.focus();
                x.run();
              }}
            >
              {x.icon}
              <span>{x.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Schermo intero: solo dove il browser lo permette alle pagine (non su iPhone, dove Safari lo riserva ai video)
 * e non nell'app installata, che è già a tutto schermo.
 */
function useFullscreen() {
  const [supported, setSupported] = useState(false);
  const [active, setActive] = useState(false);
  useEffect(() => {
    const installed = window.matchMedia("(display-mode: standalone), (display-mode: fullscreen)").matches;
    setSupported(document.fullscreenEnabled && !installed);
    const sync = () => setActive(!!document.fullscreenElement);
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  const toggle = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
  };
  return { supported, active, toggle };
}

const ICON = { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** Un abete e una latifoglia: i tipi di bosco. */
function TreeIcon() {
  return (
    <svg {...ICON}>
      <path d="M5 1.8 1.8 7.2h2L1.6 11h6.8L6.2 7.2h2Z" />
      <path d="M5 11v3.2" />
      <circle cx="11.6" cy="6.6" r="3" />
      <path d="M11.6 9.6v4.6" />
    </svg>
  );
}

/** Tre colonne di altezza diversa, viste di tre quarti. */
function ColumnsIcon() {
  return (
    <svg {...ICON}>
      <path d="M1.8 9.4 4 8.3l2.2 1.1v4L4 14.500l-2.200-1.100Z" />
      <path d="M1.800 9.400 4 10.500l2.200-1.100M4 10.500v4" />
      <path d="M8.600 3.200 11.400 1.800l2.800 1.400v8.600l-2.800 1.400-2.800-1.400Z" />
      <path d="m8.600 3.200 2.800 1.400 2.800-1.400M11.400 4.600v8.600" />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg {...ICON}>
      <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" />
    </svg>
  );
}

function ShrinkIcon() {
  return (
    <svg {...ICON}>
      <path d="M6 2v4H2M14 6h-4V2M10 14v-4h4M2 10h4v4" />
    </svg>
  );
}

/** Simboli in colonna con le loro voci. */
function LegendIcon() {
  return (
    <svg {...ICON}>
      <circle cx="3.6" cy="4" r="1.6" />
      <circle cx="3.6" cy="12" r="1.6" />
      <path d="m2 8 1.6-1.6L5.2 8 3.6 9.6Z" />
      <path d="M8 4h6M8 8h6M8 12h6" />
    </svg>
  );
}

/** Cesto di vimini: i consigli per la raccolta. */
function BasketIcon() {
  return (
    <svg {...ICON}>
      <path d="M5 7a3 3 0 0 1 6 0" />
      <path d="M2.2 7h11.6l-1.3 5.9a1.2 1.2 0 0 1-1.2.9H4.7a1.2 1.2 0 0 1-1.2-.9Z" />
      <path d="M6.3 9.4v2.3M9.7 9.4v2.3" />
    </svg>
  );
}

/** Teschio: i funghi tossici. */
function PoisonIcon() {
  return (
    <svg {...ICON}>
      <path d="M8 1.9c-3 0-5.2 2.1-5.2 4.9 0 1.6.7 2.9 1.8 3.7v2.1c0 .5.4.9.9.9h5c.5 0 .9-.4.9-.9v-2.1c1.1-.8 1.8-2.1 1.8-3.7 0-2.8-2.2-4.9-5.2-4.9Z" />
      <circle cx="5.9" cy="7.2" r="1.1" />
      <circle cx="10.1" cy="7.2" r="1.1" />
      <path d="M6.9 13.5v-1.7M9.1 13.5v-1.7" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg {...ICON}>
      <circle cx="8" cy="8" r="6.3" />
      <path d="M8 7.3v4" />
      <path d="M8 4.8v.05" strokeWidth={2} />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg {...ICON}>
      <path d="M8 4.3C6.7 3.3 4.8 3 2.4 3.3v9.2c2.4-.3 4.3 0 5.6 1 1.3-1 3.2-1.3 5.6-1V3.3C11.2 3 9.3 3.3 8 4.3Zm0 0v9.2" />
    </svg>
  );
}
