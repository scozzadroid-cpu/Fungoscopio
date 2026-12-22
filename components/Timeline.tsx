"use client";

import type { CSSProperties } from "react";
import { TIMELINE_FROM, TIMELINE_TO } from "@/lib/regions";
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
  /** Superficie con indice ≥ "alta" per ogni giorno della finestra (km²). */
  area: number[];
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

export default function Timeline(p: Props) {
  const { t, loc } = useI18n();
  const days = [];
  for (let k = p.from; k <= p.to; k++) days.push(k);
  const rainMax = Math.max(5, ...days.map((d) => p.rain[d]));
  const areaMax = Math.max(1, ...p.area);
  const sel = p.todayIndex + p.dayOffset;
  const selK = sel - p.from;
  const atEnd = sel >= p.to;
  const progress = p.to > p.from ? (sel - p.from) / (p.to - p.from) : 0;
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

  return (
    <div
      className={`timeline glass${p.active ? "" : " is-inactive"}${p.compact ? " is-compact" : ""}`}
      style={{ "--days": days.length } as CSSProperties}
    >
      <div className="timeline-head">
        <button
          className={`play-btn${p.playing ? " is-playing" : ""}`}
          onClick={p.onPlay}
          aria-label={p.playing ? t("Ferma lo scorrimento dei giorni") : atEnd ? t("Rivedi i giorni dall'inizio") : t("Fai scorrere i giorni")}
          title={p.playing ? t("Ferma") : atEnd ? t("Rivedi dall'inizio") : t("Fai scorrere i giorni")}
          style={{ "--play-progress": `${progress * 100}%` } as CSSProperties}
        >
          <PlayIcon state={p.playing ? "pause" : atEnd ? "replay" : "play"} />
          <span className="play-label">{p.playing ? t("Pausa") : atEnd ? t("Da capo") : t("Scorri i giorni")}</span>
        </button>
        <div className="timeline-date">
          <strong>{longDate(p.dates[sel], loc)}</strong>
          <span>{rel}</span>
        </div>
        <div className="timeline-stats">
          <div>
            <span className="stat-val accent">{num(Math.round(p.area[selK] ?? 0))}</span>
            <span className="stat-unit">{t("km² favorevoli")}</span>
          </div>
          <div>
            <span className="stat-val blue">{num(p.rain[sel] ?? 0, 1)}</span>
            <span className="stat-unit">{t("mm pioggia media")}</span>
          </div>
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

      <div className="timeline-days">
        {days.map((d, k) => {
          const offset = d - p.todayIndex;
          return (
            <button
              key={d}
              className={`tday${d === sel ? " is-sel" : ""}${offset === 0 && !p.simulated ? " is-today" : ""}${offset > 0 ? " is-forecast" : ""}`}
              onClick={() => p.onDayOffset(offset)}
              title={t("{date}: {rain} mm, {area} km² favorevoli", {
                date: longDate(p.dates[d], loc),
                rain: num(p.rain[d], 1),
                area: num(Math.round(p.area[k])),
              })}
              aria-label={longDate(p.dates[d], loc)}
            >
              <span className="tday-track is-up">
                <span className="tday-area" style={{ height: `${(p.area[k] / areaMax) * 100}%` }} />
              </span>
              <span className="tday-track is-down">
                <span className="tday-rain" style={{ height: `${Math.min(1, p.rain[d] / rainMax) * 100}%` }} />
              </span>
              <span className="tday-label">
                {offset === 0 && !p.simulated && <span className="tday-today">{t("oggi")}</span>}
                <span className="tday-num">{new Date(p.dates[d] + "T12:00:00Z").getUTCDate()}</span>
              </span>
            </button>
          );
        })}
      </div>

      <input
        className="timeline-range"
        type="range"
        min={Math.max(TIMELINE_FROM, p.from - p.todayIndex)}
        max={Math.min(TIMELINE_TO, p.to - p.todayIndex)}
        step={1}
        value={p.dayOffset}
        onChange={(e) => p.onDayOffset(Number(e.target.value))}
        aria-label={t("Giorno")}
      />
      <div className="timeline-legend">
        <span>
          <i className="sw accent" /> {t("superficie favorevole (indice ≥ 55)")}
        </span>
        <span>
          <i className="sw blue" /> {t("pioggia media regionale")}
        </span>
        {!p.simulated && (
          <span>
            <i className="sw is-dash" /> {t("inizio previsione")}
          </span>
        )}
        {!p.active && <span className="muted">{t("il livello scelto non dipende dal giorno")}</span>}
      </div>
    </div>
  );
}
