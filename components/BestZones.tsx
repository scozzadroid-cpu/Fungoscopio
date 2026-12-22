"use client";

import { useI18n } from "@/lib/i18n";
import { indexClass } from "@/lib/model";
import type { BestZone } from "@/lib/bestZones";
import { speciesById, type Species } from "@/lib/species";
import { longDate } from "./Timeline";

export interface BestZonesProps {
  /** Null finché la previsione non è pronta. */
  zones: BestZone[] | null;
  date: string;
  /** Giorno mostrato: oggi, un altro giorno della linea del tempo o uno del simulatore. */
  isToday: boolean;
  /** Giorno della finestra con le zone migliori, se quello scelto non ne ha. */
  better: { offset: number; date: string } | null;
  /** I filtri della mappa tolgono tutte le zone buone. */
  hiddenByFilters: boolean;
  onClearFilters: () => void;
  species: Species[];
  /** Specie di stagione da provare al posto di quelle scelte. */
  alternatives: string[];
  onZone: (z: BestZone) => void;
  onDay: (offset: number) => void;
  onSpecies: (id: string) => void;
}

const GOOD_MONTH = 0.8;

/** Mesi migliori di una specie, come "settembre–ottobre". */
function bestMonths(s: Species, loc: string): string {
  const good = s.model.season.map((v) => v >= GOOD_MONTH);
  const name = (m: number) => new Intl.DateTimeFormat(loc, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, m, 15)));
  const runs: string[] = [];
  for (let m = 0; m < 12; m++) {
    if (!good[m] || (m > 0 && good[m - 1])) continue;
    let end = m;
    while (end < 11 && good[end + 1]) end++;
    runs.push(end > m ? `${name(m)}–${name(end)}` : name(m));
  }
  return runs.join(", ");
}

/** Dove andare: le zone note con l'indice più alto nel giorno scelto; se non ce ne sono, quando o che cosa provare. */
export default function BestZones(p: BestZonesProps) {
  const { t, loc } = useI18n();
  const title = p.isToday ? t("Dove andare oggi") : t("Dove andare: {d}", { d: p.date ? longDate(p.date, loc) : "" });
  if (!p.zones)
    return (
      <section className="best" aria-label={title}>
        <h2 className="best-title">{title}</h2>
        <p className="best-note">{t("Calcolo la previsione…")}</p>
      </section>
    );
  if (p.zones.length)
    return (
      <section className="best" aria-label={title}>
        <h2 className="best-title">
          {title}
          <small>{p.species.length === 1 ? t(p.species[0].name) : t("la migliore fra {n} specie", { n: p.species.length })}</small>
        </h2>
        <ol className="best-list">
          {p.zones.map((b, k) => (
            <li key={b.zone.id}>
              <button onClick={() => p.onZone(b)}>
                <span className="best-rank">{k + 1}</span>
                <span className="best-name">
                  {b.zone.name.split(" (")[0]}
                  {b.zone.name.includes(" (") && <small>{b.zone.name.split(" (")[1].replace(")", "")}</small>}
                </span>
                <span className={`best-class is-${indexClass(b.value).toLowerCase()}`}>{t(indexClass(b.value))} {Math.round(b.value * 100)}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>
    );
  if (p.hiddenByFilters)
    return (
      <section className="best" aria-label={title}>
        <h2 className="best-title">{title}</h2>
        <p className="best-note">{t("Nessuna zona nota passa i tuoi filtri.")}</p>
        <div className="best-actions">
          <button onClick={p.onClearFilters}>{t("Togli i filtri")}</button>
        </div>
      </section>
    );
  const months = p.species.length === 1 ? bestMonths(p.species[0], loc) : "";
  return (
    <section className="best" aria-label={title}>
      <h2 className="best-title">{title}</h2>
      <p className="best-note">
        {p.better ? t("Condizioni scarse in tutte le zone note.") : t("Condizioni scarse ovunque, anche nei prossimi giorni.")}
        {months && ` ${t("Periodo migliore: {m}.", { m: months })}`}
      </p>
      {(p.better || p.alternatives.length > 0) && (
        <div className="best-actions">
          {p.better && <button onClick={() => p.onDay(p.better!.offset)}>{t("Meglio {d}", { d: longDate(p.better.date, loc) })}</button>}
          {p.alternatives.map((id) => (
            <button key={id} onClick={() => p.onSpecies(id)}>
              {t("Prova: {s}", { s: t(speciesById(id).name) })}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
