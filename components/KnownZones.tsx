"use client";

import type { KnownZone } from "@/lib/bestZones";
import { useI18n } from "@/lib/i18n";
import { longDate } from "./Timeline";

export interface KnownZonesProps {
  /** Quante zone sono documentate per le specie scelte nel mese mostrato. */
  documented: number;
  good: KnownZone[];
  date: string;
  isToday: boolean;
  onZone: (z: KnownZone) => void;
  /** Apre la scheda della zona, con la fonte e le regole locali. */
  onSource: (id: number) => void;
}

/** Oltre queste, l'elenco non aiuta più a scegliere: si dice quante sono. */
const SHOWN = 5;

type T = ReturnType<typeof useI18n>["t"];

/** Quello che si legge senza aprire la sezione. */
export const zonesHint = ({ documented, good }: Pick<KnownZonesProps, "documented" | "good">, t: T): string =>
  !documented
    ? t("nessuna documentata per queste specie in questo periodo")
    : good.length
      ? t("buone condizioni in {n} su {m}", { n: good.length, m: documented })
      : t("nessuna con buone condizioni, su {m}", { m: documented });

/** Zone che le fonti documentano per le specie scelte, in questo periodo, e dove le condizioni del giorno sono buone. */
export default function KnownZones(p: KnownZonesProps) {
  const { t, loc } = useI18n();
  if (!p.documented)
    return <p className="best-note">{t("Riviste, stampa locale e parchi citano queste zone per porcini e giallarelle, da maggio a novembre. Per le altre specie o in altri mesi guarda la mappa.")}</p>;
  const day = p.isToday ? t("oggi") : longDate(p.date, loc);
  return (
    <>
      <p className="best-note">
        {p.good.length
          ? t("Qui le fonti citano porcini o giallarelle in questo mese, e {d} le condizioni sono buone in almeno metà della zona.", { d: day })
          : t("Nelle {m} zone documentate per queste specie, {d} le condizioni non sono buone in almeno metà della zona.", { m: p.documented, d: day })}
        {p.good.length > SHOWN && ` ${t("Sono tante: le differenze sono piccole, scegli la più comoda.")}`}
      </p>
      {p.good.length > 0 && (
        <ul className="best-list">
          {p.good.slice(0, SHOWN).map((z) => (
            <li key={z.zone.id}>
              <button className="best-go" onClick={() => p.onZone(z)}>
                <span className="best-name">
                  {z.zone.name.split(" (")[0]}
                  <small>
                    {t("indice medio {v}, buono nel {p}% della zona", { v: Math.round(z.mean * 100), p: Math.round(z.share * 100) })}
                  </small>
                </span>
              </button>
              <button className="link-btn" onClick={() => p.onSource(z.zone.id)}>
                {z.zone.reliability === "alta" ? t("più fonti") : t("una fonte")}
              </button>
            </li>
          ))}
        </ul>
      )}
      {p.good.length > SHOWN && <p className="best-note">{t("Le altre {n} hanno il cerchio bianco pieno sulla mappa.", { n: p.good.length - SHOWN })}</p>}
    </>
  );
}
