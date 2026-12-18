import { ID_CARDS, SPORE_COLOR } from "@/lib/idcards";
import type { TestId } from "@/lib/fieldtests";
import TestIcon from "./TestIcon";

/** Carta d'identità di un fungo: i caratteri da controllare sul campo, ognuno con l'icona della sua prova. */
export default function IdCardView({ slug, onGuide }: { slug: string; onGuide?: (t: TestId) => void }) {
  const card = ID_CARDS[slug];
  if (!card) return null;
  const t = card.text;
  const spores = card.key.spores ?? [];
  const rows: { test: TestId; label: string; value?: string; swatch?: boolean }[] = [
    { test: "sotto", label: "Sotto il cappello", value: t.sotto },
    { test: "sporata", label: "Sporata", value: t.sporata, swatch: true },
    { test: "anello", label: "Anello", value: t.anello },
    { test: "base", label: "Base del gambo", value: t.base },
    { test: "taglio", label: "Carne al taglio", value: t.taglio },
    { test: "latte", label: "Latte", value: t.latte },
    { test: "odore", label: "Odore", value: t.odore },
    { test: "sapore", label: "Sapore", value: t.sapore },
    { test: "crescita", label: "Cresce", value: t.crescita },
    { test: "reagente", label: "Reattivi", value: t.reagenti },
  ];
  return (
    <div className="idcard">
      <dl className="idcard-grid">
        {rows
          .filter((r) => r.value)
          .map((r) => (
            <div key={r.test} className="idcard-row">
              <dt>
                {onGuide ? (
                  <button type="button" className="idcard-test" onClick={() => onGuide(r.test)} title="Come si fa questa prova">
                    <TestIcon test={r.test} size={14} />
                    {r.label}
                  </button>
                ) : (
                  <span className="idcard-test">
                    <TestIcon test={r.test} size={14} />
                    {r.label}
                  </span>
                )}
              </dt>
              <dd>
                {r.swatch &&
                  spores.map((s) => <i key={s} className="spore-swatch" style={{ background: SPORE_COLOR[s].color }} title={SPORE_COLOR[s].label} />)}
                {r.value}
              </dd>
            </div>
          ))}
      </dl>
      {card.decisive.length > 0 && (
        <div className="idcard-decisive">
          <b>Segni decisivi</b>
          <ul className="bullets">
            {card.decisive.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
