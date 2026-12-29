"use client";

import { FOREST_INFO } from "@/lib/forest";
import { colorAt, score100, scoreInk, type LayerDef } from "@/lib/layers";
import { indexClass, type Cells } from "@/lib/model";
import { SPECIES } from "@/lib/species";
import type { Zone } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import type { HoverInfo } from "./MapView";

interface Props {
  hover: NonNullable<HoverInfo>;
  cells: Cells;
  layer: LayerDef;
  values: Float32Array | null;
  /** Le due specie a confronto con i loro indici. */
  pair: { name: string; values: Float32Array }[] | null;
  span: number;
  dayIdx: number;
  sightingSpecies: string[];
  zones: Zone[];
  /** La cella è esclusa dai filtri. */
  hidden?: boolean;
}

export default function HoverCard({ hover, cells, layer, values, pair, span, dayIdx, sightingSpecies, zones, hidden }: Props) {
  const { t, loc } = useI18n();
  const style = { left: hover.x + 16, top: hover.y + 16 };
  const monthName = (m: number) => new Date(2000, m - 1, 1).toLocaleString(loc, { month: "short" });

  if (hover.kind === "zone") {
    const z = zones.find((x) => x.id === hover.id);
    if (!z) return null;
    return (
      <div className="hover-card glass" style={style}>
        <div className="eyebrow">
          {z.restricted ? t("Zona a raccolta limitata") : t("Zona nota")} · {t("affidabilità")} {z.reliability}
        </div>
        <b>{z.name}</b>
        <div className="hover-meta">
          {z.species.length ? z.species.join(" · ") : t("specie n.d.")} · {z.months}
        </div>
        <div className="muted small">{t("Clicca per fonti e regole")}</div>
      </div>
    );
  }

  if (hover.kind === "sighting") {
    const sp = SPECIES.find((s) => s.id === sightingSpecies[hover.species]);
    return (
      <div className="hover-card glass" style={style}>
        <div className="eyebrow">{t("Avvistamento GBIF")}</div>
        <b>{sp?.name ?? "—"}</b> <em>{sp?.scientific}</em>
        <div className="muted">
          {hover.year ? `${hover.month ? monthName(hover.month) + " " : ""}${hover.year}` : t("data ignota")}
        </div>
      </div>
    );
  }

  const i = hover.index;
  const v = values ? (layer.daily ? values[i * span + dayIdx] : values[i]) : NaN;
  const isIndex = layer.id === "forecast" || layer.id === "habitat";
  // Carta dei boschi: il bosco esattamente sotto il mouse, non quello prevalente nella cella
  const here = layer.id === "forest" ? hover.forest : undefined;
  const cellData = `${FOREST_INFO[cells.f1[i]] ? t(FOREST_INFO[cells.f1[i]].label) : ""} · ${Math.round(cells.elev[i])} m · pH ${cells.ph[i].toLocaleString(loc, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`;
  if (here !== undefined) {
    return (
      <div className="hover-card glass" style={style}>
        <div className="eyebrow">{t("Bosco in questo punto")}</div>
        {here ? (
          <>
            <div className="hover-value">
              <i style={{ background: FOREST_INFO[here].color }} />
              <b>{t(FOREST_INFO[here].label)}</b>
            </div>
            <div className="muted">{t(FOREST_INFO[here].trees)}</div>
          </>
        ) : (
          <div className="hover-value">
            <b>{t("Fuori dal bosco")}</b>
          </div>
        )}
        <div className="hover-meta">
          {t("Cella:")} {cellData}
        </div>
        <div className="muted small">{t("Clicca per i dettagli")}</div>
      </div>
    );
  }
  return (
    <div className="hover-card glass" style={style}>
      <div className="eyebrow">{hidden ? `${t(layer.short)} · ${t("fuori dai filtri")}` : t(layer.short)}</div>
      {pair &&
        pair.map((s, k) => {
          const x = s.values[i * span + dayIdx];
          return (
            <div key={s.name} className="hover-value">
              <i style={{ background: layer.stops[k * 2].color }} />
              <span>{t(s.name)}</span> <b style={{ color: scoreInk(x) }}>{score100(x)}</b>
              <span className="muted">/100 · {t(indexClass(x).toLowerCase())}</span>
            </div>
          );
        })}
      {!pair && Number.isFinite(v) && (
        <div className="hover-value">
          <i style={{ background: layer.kind === "categorical" ? layer.stops[v]?.color : colorAt(layer.stops, v) }} />
          <b style={isIndex ? { color: scoreInk(v) } : undefined}>{layer.format(v)}</b>
          {isIndex && <span className="muted">/100 ·</span>}
          {isIndex && <span style={{ color: scoreInk(v) }}>{t(indexClass(v).toLowerCase())}</span>}
        </div>
      )}
      <div className="hover-meta">{cellData}</div>
      <div className="muted small">{t("Clicca per i dettagli")}</div>
    </div>
  );
}
