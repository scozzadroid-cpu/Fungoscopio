"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function useWidth<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

export const shortDate = (iso: string) => {
  const [, m, d] = iso.split("-");
  return `${Number(d)}/${Number(m)}`;
};

const PAD = { l: 30, r: 8, t: 8, b: 18 };

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

interface TimeChartProps {
  dates: string[];
  todayIndex: number;
  markerIndex?: number;
  height?: number;
  unit: string;
  ariaLabel: string;
  tooltip: (i: number) => ReactNode;
  children: (ctx: { x: (i: number) => number; y: (v: number) => number; bw: number; innerH: number }) => ReactNode;
  yMin: number;
  yMax: number;
  ticks?: number[];
}

/** Telaio comune: asse y unico, griglia leggera, marcatori oggi/giorno selezionato, hover per giorno. */
function TimeChart({ dates, todayIndex, markerIndex, height = 120, unit, ariaLabel, tooltip, children, yMin, yMax, ticks }: TimeChartProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const n = dates.length;
  const innerW = Math.max(10, width - PAD.l - PAD.r);
  const innerH = height - PAD.t - PAD.b;
  const bw = innerW / n;
  const x = (i: number) => PAD.l + i * bw + bw / 2;
  const y = (v: number) => PAD.t + innerH - ((v - yMin) / (yMax - yMin || 1)) * innerH;
  const tickVals = ticks ?? [yMin, (yMin + yMax) / 2, yMax];
  const labelEvery = Math.ceil(n / Math.max(2, Math.floor(innerW / 46)));

  return (
    <div ref={ref} className="chart" onMouseLeave={() => setHover(null)}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={ariaLabel}>
          {tickVals.map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={width - PAD.r} y1={y(t)} y2={y(t)} className="chart-grid" />
              <text x={PAD.l - 5} y={y(t)} className="chart-tick" textAnchor="end" dominantBaseline="middle">
                {Math.round(t)}
              </text>
            </g>
          ))}
          {todayIndex >= 0 && todayIndex < n && (
            <rect x={PAD.l + todayIndex * bw} y={PAD.t} width={innerW - todayIndex * bw} height={innerH} className="chart-forecast" />
          )}
          {children({ x, y, bw, innerH })}
          {markerIndex !== undefined && markerIndex >= 0 && (
            <line x1={x(markerIndex)} x2={x(markerIndex)} y1={PAD.t - 2} y2={PAD.t + innerH} className="chart-marker" />
          )}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + innerH} className="chart-crosshair" />}
          {dates.map((d, i) =>
            i % labelEvery === 0 ? (
              <text key={d} x={x(i)} y={height - 4} className="chart-tick" textAnchor="middle">
                {shortDate(d)}
              </text>
            ) : null,
          )}
          <rect
            x={PAD.l}
            y={0}
            width={innerW}
            height={height}
            fill="transparent"
            onMouseMove={(e) => {
              const r = (e.currentTarget as SVGRectElement).getBoundingClientRect();
              const i = Math.floor(((e.clientX - r.left) / r.width) * n);
              setHover(Math.max(0, Math.min(n - 1, i)));
            }}
          />
        </svg>
      )}
      {hover !== null && width > 0 && (
        <div className="chart-tip" style={{ left: Math.min(Math.max(x(hover), 70), width - 70) }}>
          <div className="chart-tip-date">
            {shortDate(dates[hover])}
            {hover > todayIndex ? " · previsione" : hover === todayIndex ? " · oggi" : ""}
          </div>
          {tooltip(hover)}
        </div>
      )}
    </div>
  );
}

export function RainChart(props: { dates: string[]; values: number[]; todayIndex: number; markerIndex?: number; highlight?: number }) {
  const { dates, values, todayIndex, markerIndex, highlight } = props;
  const max = niceMax(Math.max(10, ...values));
  return (
    <TimeChart
      dates={dates}
      todayIndex={todayIndex}
      markerIndex={markerIndex}
      unit="mm"
      ariaLabel="Pioggia giornaliera in millimetri"
      yMin={0}
      yMax={max}
      ticks={[0, max / 2, max]}
      tooltip={(i) => <div className="chart-tip-val">{values[i].toFixed(1)} mm</div>}
    >
      {({ x, y, bw }) =>
        values.map((v, i) => {
          if (v < 0.1) return null;
          const w = Math.max(1, bw - 2);
          const top = y(v);
          const h = y(0) - top;
          const r = Math.min(2, w / 2, h);
          return (
            <path
              key={i}
              d={`M${x(i) - w / 2},${y(0)} V${top + r} Q${x(i) - w / 2},${top} ${x(i) - w / 2 + r},${top} H${x(i) + w / 2 - r} Q${x(i) + w / 2},${top} ${x(i) + w / 2},${top + r} V${y(0)} Z`}
              className={`rain-bar${i > todayIndex ? " is-forecast" : ""}${i === highlight ? " is-trigger" : ""}`}
            />
          );
        })
      }
    </TimeChart>
  );
}

export function TempChart(props: { dates: string[]; mean: number[]; min: number[]; max: number[]; todayIndex: number; markerIndex?: number; band?: [number, number] }) {
  const { dates, mean, min, max, todayIndex, markerIndex, band } = props;
  const lo = Math.floor(Math.min(...min, band?.[0] ?? 99) / 5) * 5;
  const hi = Math.ceil(Math.max(...max, band?.[1] ?? -99) / 5) * 5;
  return (
    <TimeChart
      dates={dates}
      todayIndex={todayIndex}
      markerIndex={markerIndex}
      unit="°C"
      ariaLabel="Temperatura media, minima e massima giornaliera"
      yMin={lo}
      yMax={hi}
      ticks={[lo, Math.round((lo + hi) / 2), hi]}
      tooltip={(i) => (
        <div className="chart-tip-val">
          media {mean[i].toFixed(1)}° · min {min[i].toFixed(0)}° · max {max[i].toFixed(0)}°
        </div>
      )}
    >
      {({ x, y }) => (
        <>
          {band && <rect x={x(0)} width={x(dates.length - 1) - x(0)} y={y(band[1])} height={y(band[0]) - y(band[1])} className="temp-optimum" />}
          <path
            className="temp-band"
            d={`M${max.map((v, i) => `${x(i)},${y(v)}`).join(" L")} L${min
              .map((v, i) => `${x(i)},${y(v)}`)
              .reverse()
              .join(" L")} Z`}
          />
          <path className="temp-line" d={`M${mean.map((v, i) => `${x(i)},${y(v)}`).join(" L")}`} />
        </>
      )}
    </TimeChart>
  );
}

export function IndexChart(props: { dates: string[]; values: number[]; todayIndex: number; markerIndex?: number; color: string; label: string }) {
  const { dates, values, todayIndex, markerIndex, color, label } = props;
  return (
    <TimeChart
      dates={dates}
      todayIndex={todayIndex}
      markerIndex={markerIndex}
      height={92}
      unit=""
      ariaLabel={`Indice di fruttificazione: ${label}`}
      yMin={0}
      yMax={100}
      ticks={[0, 50, 100]}
      tooltip={(i) => <div className="chart-tip-val">indice {Math.round(values[i] * 100)}</div>}
    >
      {({ x, y }) => (
        <>
          <path
            d={`M${x(0)},${y(0)} L${values.map((v, i) => `${x(i)},${y(v * 100)}`).join(" L")} L${x(values.length - 1)},${y(0)} Z`}
            fill={color}
            opacity={0.14}
          />
          <path d={`M${values.map((v, i) => `${x(i)},${y(v * 100)}`).join(" L")}`} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
        </>
      )}
    </TimeChart>
  );
}

export function Meter({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="meter" title={hint}>
      <div className="meter-head">
        <span>{label}</span>
        <span className="meter-val">{Math.round(value * 100)}%</span>
      </div>
      <div className="meter-track">
        <div className="meter-fill" style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
      </div>
      {hint && <div className="meter-hint">{hint}</div>}
    </div>
  );
}
