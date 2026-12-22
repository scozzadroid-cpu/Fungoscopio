"use client";

import { useState } from "react";
import { FOREST_GROUPS, FOREST_INFO, PICKABLE_CLASSES, classesOfGroup, classesOfKeys, forestGroupIndex, keysOfClasses, type ForestClass } from "@/lib/forest";
import { useI18n } from "@/lib/i18n";
import Chevron from "./Chevron";

/** km² dove il bosco prevale e dove copre almeno un quarto della cella. */
export type Area = [main: number, part: number];
export interface ForestArea {
  classes: Partial<Record<ForestClass, Area>>;
  groups: Area[];
}

interface Props {
  keys: number[];
  share: "main" | "part";
  /** Boschi adatti alle specie spuntate, come chiavi. */
  suited: number[];
  many: boolean;
  area: ForestArea | null;
  onChange: (keys: number[], share: "main" | "part") => void;
}

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const childrenOf = (c: ForestClass) => PICKABLE_CLASSES.filter((x) => FOREST_INFO[x].parent === c);

/**
 * Scelta dei boschi per chi cerca un albero preciso: si scrive il nome dell'albero, oppure si apre un gruppo e si
 * spuntano le sue classi. Le classi staccate da un'altra (il noccioleto dalle boscaglie) stanno sotto la loro.
 */
export default function ForestPicker({ keys, share, suited, many, area, onChange }: Props) {
  const { t, loc } = useI18n();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<number[]>([]);
  const chosen = classesOfKeys(keys);
  const good = classesOfKeys(suited);
  const col = share === "part" ? 1 : 0;
  const km2 = (a?: Area) => (a ? `${Math.round(a[col]).toLocaleString(loc)} km²` : "");

  const put = (next: Set<ForestClass>, nextShare = share) => {
    const k = keysOfClasses(next);
    // senza boschi scelti la seconda scelta non ha effetto: torna com'era, così "nessun filtro" resta tale
    onChange(k, k.length ? nextShare : "main");
  };
  const flip = (list: ForestClass[], on: boolean) => {
    const next = new Set(chosen);
    for (const c of list) (on ? next.add(c) : next.delete(c));
    put(next);
  };

  const q = plain(query.trim());
  const found = q
    ? PICKABLE_CLASSES.filter((c) => plain(`${t(FOREST_INFO[c].label)} ${t(FOREST_INFO[c].trees)} ${t(FOREST_GROUPS[forestGroupIndex(c)].label)}`).includes(q))
    : [];

  const row = (c: ForestClass, where?: string) => {
    const on = chosen.has(c);
    const kids = childrenOf(c);
    return (
      <li key={c} className={FOREST_INFO[c].parent && !where ? "is-child" : undefined}>
        <label className={`forest-row${on ? " is-on" : ""}`}>
          <input type="checkbox" className="sr-only" checked={on} onChange={() => flip([c, ...kids], !on)} />
          <Box state={on ? "on" : "off"} />
          <i className="swatch-dot" style={{ background: FOREST_INFO[c].color }} />
          <span className="forest-name">
            {t(FOREST_INFO[c].label)}
            <small>{where ?? t(FOREST_INFO[c].trees)}</small>
          </span>
          {good.has(c) && <Suited title={many ? t("Adatto alle specie spuntate") : t("Adatto alla specie spuntata")} />}
          <span className="forest-km">{km2(area?.classes[c])}</span>
        </label>
      </li>
    );
  };

  return (
    <div className="forest-pick">
      <input
        type="search"
        className="forest-search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && found[0]) flip([found[0], ...childrenOf(found[0])], !chosen.has(found[0]));
        }}
        placeholder={t("Cerca un albero: faggio, larice…")}
        aria-label={t("Cerca un albero o un tipo di bosco")}
        enterKeyHint="done"
      />
      <div className="chips">
        <button type="button" className="chip" disabled={!suited.length || keysOfClasses(good).join() === keys.join()} onClick={() => put(good)}>
          <Suited />
          {many ? t("Adatti alle specie spuntate") : t("Adatti alla specie spuntata")}
        </button>
        <button type="button" className="chip" disabled={!keys.length} onClick={() => put(new Set())}>
          {t("Tutti i boschi")}
        </button>
      </div>

      {q ? (
        <ul className="forest-tree">
          {found.map((c) => row(c, t(FOREST_GROUPS[forestGroupIndex(c)].label)))}
          {!found.length && <li className="forest-none">{t("Nessun bosco con questo nome. Prova con il nome dell'albero.")}</li>}
        </ul>
      ) : (
        <ul className="forest-tree">
          {FOREST_GROUPS.map((g, gi) => {
            const all = classesOfGroup(gi);
            const n = all.filter((c) => chosen.has(c)).length;
            const state = n === all.length ? "on" : n ? "some" : "off";
            const shown = open.includes(gi);
            return (
              <li key={g.id} className="forest-group">
                <div className={`forest-row is-group${state !== "off" ? " is-on" : ""}`}>
                  <label>
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={state === "on"}
                      ref={(el) => {
                        if (el) el.indeterminate = state === "some";
                      }}
                      onChange={() => flip(all, state !== "on")}
                    />
                    <Box state={state} />
                    <i className="swatch-dot" style={{ background: g.color }} />
                    <span className="forest-name">
                      {t(g.label)}
                      {all.length > 1 && <small>{n ? t("{n} di {m} tipi", { n, m: all.length }) : t("{m} tipi", { m: all.length })}</small>}
                    </span>
                    {all.some((c) => good.has(c)) && <Suited title={many ? t("Adatto alle specie spuntate") : t("Adatto alla specie spuntata")} />}
                    <span className="forest-km">{km2(area?.groups[gi])}</span>
                  </label>
                  {all.length > 1 && (
                    <button
                      type="button"
                      className="forest-open"
                      aria-expanded={shown}
                      aria-label={t("{nome}: mostra i tipi", { nome: t(g.label) })}
                      onClick={() => setOpen(shown ? open.filter((x) => x !== gi) : [...open, gi])}
                    >
                      <Chevron up={shown} />
                    </button>
                  )}
                </div>
                {shown && <ul>{all.filter((c) => !FOREST_INFO[c].parent).flatMap((c) => [row(c), ...childrenOf(c).map((k) => row(k))])}</ul>}
              </li>
            );
          })}
        </ul>
      )}

      <div className="forest-share" role="radiogroup" aria-label={t("Quanto bosco deve esserci")}>
        {(["main", "part"] as const).map((s) => (
          <button key={s} type="button" role="radio" aria-checked={share === s} className={`chip${share === s ? " is-on" : ""}`} disabled={!keys.length} onClick={() => put(chosen, s)}>
            {s === "main" ? t("Solo dove prevale") : t("Anche dove è almeno un quarto")}
          </button>
        ))}
      </div>
      <p className="fineprint">{t("Ogni cella ha un bosco che prevale e spesso altri in parte minore: i boschi rari, come cembrete e pioppeti di tremolo, quasi mai prevalgono.")}</p>
    </div>
  );
}

function Box({ state }: { state: "on" | "some" | "off" }) {
  return (
    <span className={`forest-box is-${state}`} aria-hidden>
      {state !== "off" && (
        <svg width="12" height="12" viewBox="0 0 12 12">
          <path d={state === "on" ? "M2.5 6.4 5 8.8l4.5-5.3" : "M3 6h6"} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
}

function Suited({ title }: { title?: string }) {
  return (
    <span className="multi-suited" title={title}>
      <svg width="12" height="12" viewBox="0 0 16 16" aria-hidden>
        <path d="M3 13c0-6 4-10 10-10 0 6-4 10-10 10Zm0 0 6-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
