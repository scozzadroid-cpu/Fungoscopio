"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useI18n } from "@/lib/i18n";
import Chevron from "./Chevron";
import { EyeOff } from "./Sidebar";

interface Props {
  dates: string[];
  todayIndex: number;
  from: number;
  to: number;
  dayOffset: number;
  onDayOffset: (d: number) => void;
  playing: boolean;
  onPlay: () => void;
  /** Pioggia media regionale per tutti i giorni (mm). */
  rain: number[];
  /** Temperatura media regionale per tutti i giorni (°C). */
  temp: number[];
  /** Superficie con indice ≥ "alta" per ogni giorno della finestra (km²). */
  area: number[];
  /** I km² sono ancora delle specie scelte prima. */
  stale: boolean;
  active: boolean;
  compact: boolean;
  onCompact: () => void;
  onHide: () => void;
  /** Simulatore: "oggi" è un giorno passato e i giorni dopo sono osservati, non previsti. */
  simulated?: boolean;
}

/** Data breve, per esempio "lun 5 ott" in italiano o "Mon 5 Oct" in inglese. */
export function longDate(iso: string, loc = "it-IT") {
  return new Intl.DateTimeFormat(loc, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(iso + "T12:00:00Z"),
  );
}

function PlayIcon({ state }: { state: "play" | "pause" | "replay" }) {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      {state === "play" && <path d="M4 2.6v8.8a.6.6 0 0 0 .9.5l7-4.4a.6.6 0 0 0 0-1L4.9 2.1a.6.6 0 0 0-.9.5Z" fill="currentColor" />}
      {state === "pause" && (
        <>
          <rect x="3" y="2.5" width="2.8" height="9" rx="0.8" fill="currentColor" />
          <rect x="8.2" y="2.5" width="2.8" height="9" rx="0.8" fill="currentColor" />
        </>
      )}
      {state === "replay" && (
        <>
          <path d="M2.8 7a4.2 4.2 0 1 0 1.3-3" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M3.2 1.6v2.8H6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

/** Il livello del terreno, in percentuale dell'altezza: sopra crescono i funghi, sotto scende la pioggia. */
const GROUND = 58;
/** Spazio libero in cima, per la scritta "previsione". */
const TOP = 16;

/** Curva morbida che passa per tutti i punti senza inventare picchi tra un giorno e l'altro (cubica monotona). */
function smooth(pts: [number, number][]): string {
  const n = pts.length;
  if (n < 2) return "";
  const d = pts.slice(1).map((p, i) => (p[1] - pts[i][1]) / (p[0] - pts[i][0]));
  const m = pts.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  let out = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = (pts[i + 1][0] - pts[i][0]) / 3;
    out += `C${pts[i][0] + h},${pts[i][1] + m[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - m[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return out;
}

/** Il numero scorre fino al valore nuovo; fermo per chi chiede meno animazioni. */
function useTween(value: number, ms = 320): number {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = value;
      setShown(value);
      return;
    }
    const t0 = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      // il primo fotogramma può avere un orario di poco precedente a t0
      const k = Math.max(0, Math.min(1, (now - t0) / ms));
      from.current = k === 1 ? value : start + (value - start) * (1 - (1 - k) ** 3);
      setShown(from.current);
      if (k < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

export default function Timeline(p: Props) {
  const { t, loc } = useI18n();
  const days: number[] = [];
  for (let k = p.from; k <= p.to; k++) days.push(k);
  const n = days.length;
  const rainMax = Math.max(5, ...days.map((d) => p.rain[d]));
  const areaMax = Math.max(1, ...p.area);
  const sel = p.todayIndex + p.dayOffset;
  const selK = sel - p.from;
  const atEnd = sel >= p.to;
  const rel = p.simulated
    ? p.dayOffset === 0
      ? t("giorno simulato")
      : p.dayOffset > 0
        ? t("{n} gg dopo", { n: p.dayOffset })
        : t("{n} gg prima", { n: -p.dayOffset })
    : p.dayOffset === 0
      ? t("oggi")
      : p.dayOffset > 0
        ? t("tra {n} gg · previsione", { n: p.dayOffset })
        : t("{n} gg fa", { n: -p.dayOffset });
  const num = (v: number, digits = 0) => v.toLocaleString(loc, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const weekday = (iso: string) => new Date(iso + "T12:00:00Z").getUTCDay();
  const letter = (iso: string) => new Intl.DateTimeFormat(loc, { weekday: "narrow", timeZone: "UTC" }).format(new Date(iso + "T12:00:00Z"));

  // curva della superficie favorevole: un'unità per giorno in larghezza, 0–100 in altezza
  const y = (v: number) => TOP + (1 - v / areaMax) * (GROUND - TOP);
  const pts = p.area.map((v, k): [number, number] => [k + 0.5, y(v)]);
  const line = smooth([[0, pts[0]?.[1] ?? GROUND], ...pts, [n, pts[n - 1]?.[1] ?? GROUND]]);
  const todayK = p.todayIndex - p.from;
  // con il simulatore anche i giorni dopo sono osservati: niente parte "prevista"
  const split = p.simulated ? n : Math.min(n, todayK + 1);

  const area = useTween(p.area[selK] ?? 0);
  const rain = useTween(p.rain[sel] ?? 0);
  const temp = useTween(p.temp[sel] ?? 0);

  // si tocca o si trascina ovunque sul grafico; col mouse il giorno sotto il puntatore mostra i suoi valori
  const chart = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const dayAt = (e: PointerEvent) => {
    const r = chart.current!.getBoundingClientRect();
    return Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)));
  };
  const go = (k: number) => {
    const offset = days[k] - p.todayIndex;
    if (offset !== p.dayOffset) p.onDayOffset(offset);
  };
  const tip = hover !== null && hover !== selK ? hover : null;

  return (
    <div className={`timeline glass${p.active ? "" : " is-inactive"}${p.compact ? " is-compact" : ""}`}>
      <div className="timeline-head">
        <button
          className={`play-btn${p.playing ? " is-playing" : ""}`}
          onClick={p.onPlay}
          aria-label={p.playing ? t("Ferma lo scorrimento dei giorni") : atEnd ? t("Rivedi i giorni dall'inizio") : t("Fai scorrere i giorni")}
          title={p.playing ? t("Ferma") : atEnd ? t("Rivedi dall'inizio") : t("Fai scorrere i giorni")}
        >
          <span className="play-disc">
            <PlayIcon state={p.playing ? "pause" : atEnd ? "replay" : "play"} />
          </span>
          <span className="play-label">{p.playing ? t("Pausa") : atEnd ? t("Da capo") : t("Scorri i giorni")}</span>
        </button>
        <div className="timeline-date" aria-live={p.playing ? "off" : "polite"}>
          <strong>{longDate(p.dates[sel], loc)}</strong>
          <span>{rel}</span>
        </div>
        <div className="panel-actions">
          <button
            className="icon-btn has-cap"
            onClick={p.onCompact}
            aria-label={p.compact ? t("Mostra il grafico dei giorni") : t("Riduci")}
            title={p.compact ? t("Espandi") : t("Riduci")}
          >
            <Chevron up={p.compact} />
            <span className="cap">{p.compact ? t("Espandi") : t("Riduci")}</span>
          </button>
          <button className="icon-btn" onClick={p.onHide} aria-label={t("Nascondi la linea del tempo")} title={t("Nascondi")}>
            <EyeOff />
          </button>
        </div>
      </div>

      {/* i valori del giorno fanno anche da legenda: il segno è lo stesso del grafico */}
      <p className="wx-now">
        <span>
          <i className="key-area" aria-hidden />
          <b>{p.stale ? "…" : num(Math.round(area))} km²</b> {t("favorevoli")} <span className="wx-def">{t("(indice ≥ 55)")}</span>
        </span>
        <span>
          <i className="key-rain" aria-hidden />
          <b>{num(rain, 1)} mm</b> {t("di pioggia")}
        </span>
        <span>
          <b>{num(temp, 1)} °C</b> <span className="wx-def">{t("di media")}</span>
        </span>
      </p>

      <div className="wx" style={{ "--days": n, "--sel": selK } as CSSProperties}>
        <div
          ref={chart}
          className="wx-chart"
          onPointerDown={(e) => {
            if (e.button) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setHover(null);
            go(dayAt(e));
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) go(dayAt(e));
            else if (e.pointerType === "mouse") setHover(dayAt(e));
          }}
          onPointerLeave={() => setHover(null)}
        >
          <input
            className="wx-range"
            type="range"
            min={p.from - p.todayIndex}
            max={p.to - p.todayIndex}
            step={1}
            value={p.dayOffset}
            onChange={(e) => p.onDayOffset(Number(e.target.value))}
            aria-label={t("Giorno")}
            aria-valuetext={t("{date}: {rain} mm, {area} km² favorevoli", {
              date: longDate(p.dates[sel], loc),
              rain: num(p.rain[sel] ?? 0, 1),
              area: num(Math.round(p.area[selK] ?? 0)),
            })}
          />
          <div className="wx-cursor" aria-hidden />
          <div className="wx-plot" aria-hidden>
            {split < n && (
              <span className="wx-forecast" style={{ left: `${(split / n) * 100}%` }}>
                {t("previsione")}
              </span>
            )}
            <svg className="wx-curve" viewBox={`0 0 ${n} 100`} preserveAspectRatio="none">
              <defs>
                <clipPath id="wx-past">
                  <rect x="0" y="0" width={split} height="100" />
                </clipPath>
              </defs>
              {/* i giorni misurati sono pieni, la previsione è solo il contorno */}
              <path className="wx-grown" d={`${line}L${n},${GROUND}L0,${GROUND}Z`} clipPath="url(#wx-past)" />
              <path className="wx-line" d={line} />
            </svg>
            <div className="wx-rain">
              {days.map((d, k) => (
                <i key={d} className={k >= split ? "is-next" : undefined} style={{ height: `${p.rain[d] < 0.05 ? 0 : Math.max(8, (p.rain[d] / rainMax) * 100)}%` }} />
              ))}
            </div>
            <div className="wx-dot" style={{ top: `${y(p.area[selK] ?? 0)}%` }} />
            {tip !== null && (
              <div className={`wx-tip${tip > n / 2 ? " is-left" : ""}`} style={{ "--k": tip } as CSSProperties}>
                <b>{longDate(p.dates[days[tip]], loc)}</b>
                <span>{num(Math.round(p.area[tip]))} km²</span>
                <span>{num(p.rain[days[tip]], 1)} mm</span>
                <span>{num(p.temp[days[tip]], 1)} °C</span>
              </div>
            )}
          </div>
          <div className="wx-days" aria-hidden>
            {days.map((d, k) => {
              const w = weekday(p.dates[d]);
              return (
                <span
                  key={d}
                  className={`${k === selK ? "is-sel" : ""}${k === todayK && !p.simulated ? " is-today" : ""}${w === 0 || w === 6 ? " is-weekend" : ""}`}
                >
                  <small>{letter(p.dates[d])}</small>
                  <b>{new Date(p.dates[d] + "T12:00:00Z").getUTCDate()}</b>
                </span>
              );
            })}
          </div>
        </div>
        {!p.active && <p className="wx-note">{t("il livello scelto non dipende dal giorno")}</p>}
      </div>
    </div>
  );
}
