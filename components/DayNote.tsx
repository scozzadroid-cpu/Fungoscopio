"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { speciesById, type Species } from "@/lib/species";
import { longDate } from "./Timeline";

export interface DayNoteProps {
  species: Species[];
  date: string;
  isToday: boolean;
  /** Parte di boschi e prati con indice favorevole, da 0 a 1; null mentre si calcola per specie appena scelte. */
  share: number | null;
  /** Sotto questa parte le condizioni si dicono scarse. */
  scarce: number;
  /** Celle con avvistamenti su cui è verificato l'habitat delle specie scelte. */
  checkedCells: number;
  /** Altre specie di stagione che si potrebbero cercare. */
  othersInSeason: number;
  better: { offset: number; date: string } | null;
  alternatives: string[];
  onDay: (offset: number) => void;
  onSpecies: (id: string) => void;
}

const KEY = "fungoscopio-note-read";
/** Con meno celle la verifica dell'habitat dice poco. */
const FEW_CELLS = 20;
const GOOD_MONTH = 0.8;

/** Mesi migliori di una specie, come "settembre–ottobre". */
function bestMonths(s: Species, loc: string): string {
  const good = s.model.season.map((v) => v >= GOOD_MONTH);
  const name = (m: number) => new Intl.DateTimeFormat(loc, { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, m, 15)));
  const runs: string[] = [];
  // l'anno è un giro: novembre, dicembre e gennaio sono un periodo solo
  for (let m = 0; m < 12; m++) {
    if (!good[m] || good[(m + 11) % 12]) continue;
    let len = 1;
    while (len < 12 && good[(m + len) % 12]) len++;
    runs.push(len > 1 ? `${name(m)}–${name((m + len - 1) % 12)}` : name(m));
  }
  return runs.join(", ");
}

/**
 * Quanto territorio è favorevole e che cosa la mappa non può sapere. La spiegazione si legge una volta: con "Ho capito"
 * resta solo la prima riga, e ricompare quando c'è un limite diverso da quelli già letti (altra specie, altra stagione).
 */
export default function DayNote(p: DayNoteProps) {
  const { t, loc } = useI18n();
  const one = p.species.length === 1 ? p.species[0] : null;
  const limits: { id: string; text: string }[] = [];
  if (p.species.every((s) => s.group === "legno"))
    limits.push({
      id: "legno",
      text: one ? t("Cresce sul legno: la mappa vede il tipo di bosco, non i tronchi e i ceppi.") : t("Crescono sul legno: la mappa vede il tipo di bosco, non i tronchi e i ceppi."),
    });
  else limits.push({ id: "stima", text: t("È una stima delle condizioni: non dice dove ci sono funghi.") });
  if (one && p.checkedCells < FEW_CELLS)
    limits.push({
      id: `poche-${one.id}`,
      text: p.checkedCells ? t("Per questa specie la verifica poggia su sole {n} celle con avvistamenti.", { n: p.checkedCells }) : t("Per questa specie non ci sono abbastanza avvistamenti per verificarla."),
    });
  if (p.othersInSeason === 0 && p.species.length <= 2) limits.push({ id: "stagione", text: t("Quasi tutte le altre specie ora sono fuori stagione.") });

  // null finché non si legge il browser: niente lampo della spiegazione a chi l'ha già letta
  const [read, setRead] = useState<string[] | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      setRead(JSON.parse(window.localStorage.getItem(KEY) ?? "[]"));
    } catch {
      setRead([]);
    }
  }, []);
  const full = open || (read !== null && limits.some((l) => !read.includes(l.id)));
  const ack = () => {
    const next = [...new Set([...(read ?? []), ...limits.map((l) => l.id)])];
    setRead(next);
    setOpen(false);
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // senza localStorage vale per questa visita
    }
  };

  const who = one ? t(one.name) : t("{n} specie", { n: p.species.length });
  const when = p.isToday ? t("oggi") : longDate(p.date, loc);
  const low = p.share !== null && p.share < p.scarce;
  const percent = Math.max(1, Math.round((p.share ?? 0) * 100));
  const months = low && one ? bestMonths(one, loc) : "";
  return (
    <section className="day-note" aria-label={t("Le condizioni in breve")}>
      <div className="day-note-line">
        <p>
          <b>{who}</b>
          {": "}
          {p.share === null
            ? t("calcolo la previsione…")
            : low
            ? t("{d} condizioni scarse quasi ovunque.", { d: when })
            : t("{d} condizioni buone {su}{p}% di boschi e prati.", { d: when, p: percent, su: /^(1|8|11|8\d)$/.test(String(percent)) ? "sull'" : "sul " })}
          {months && ` ${t("Periodo migliore: {m}.", { m: months })}`}
        </p>
        {!full && read !== null && (
          <button className="day-note-more" onClick={() => setOpen(true)} aria-label={t("Cosa non può dire la mappa")} title={t("Cosa non può dire la mappa")}>
            ?
          </button>
        )}
      </div>
      {full && (
        <div className="day-note-full">
          <p>{limits.map((l) => l.text).join(" ")}</p>
          <button onClick={ack}>{t("Ho capito")}</button>
        </div>
      )}
      {low && (p.better || p.alternatives.length > 0) && (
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
