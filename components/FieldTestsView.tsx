"use client";

import { useEffect, useRef } from "react";
import { EMERGENCY, MYTHS, TEST_GUIDES, type TestId } from "@/lib/fieldtests";
import { LOOKALIKE_PAIRS } from "@/lib/lookalikes";
import TestIcon from "./TestIcon";

/** Le prove sul campo: come si fanno, quali coppie risolvono, le prove popolari che non funzionano, cosa fare se si sta male. */
export default function FieldTestsView({ focus, onPair }: { focus: TestId | null; onPair: (pairId: string) => void }) {
  const refs = useRef<Partial<Record<TestId, HTMLElement | null>>>({});
  useEffect(() => {
    if (focus) refs.current[focus]?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [focus]);

  return (
    <div className="field-tests">
      <p className="lead">
        Nessuna prova da sola dice se un fungo si mangia. Messe in fila, però, separano quasi sempre il fungo buono dal suo sosia: prima quelle che
        escludono i mortali, poi le altre. Ogni coppia dei falsi amici ha le sue prove, in ordine.
      </p>

      <ul className="guide-list">
        {TEST_GUIDES.map((g) => {
          const decides = LOOKALIKE_PAIRS.filter((p) => p.tests.some((t) => t.test === g.id && t.weight === "decisiva"));
          return (
            <li
              key={g.id}
              ref={(el) => {
                refs.current[g.id] = el;
              }}
              className={`guide${focus === g.id ? " is-focus" : ""}`}
            >
              <h4>
                <span className="guide-icon">
                  <TestIcon test={g.id} size={18} />
                </span>
                {g.name}
              </h4>
              <p className="guide-short">{g.short}</p>
              <ol className="guide-steps">
                {g.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
              {g.time && (
                <p className="guide-meta">
                  <b>Tempo</b> {g.time}
                </p>
              )}
              {g.caution && (
                <p className="guide-caution">
                  <b>Attenzione</b> {g.caution}
                </p>
              )}
              {decides.length > 0 && (
                <div className="guide-pairs">
                  <span>Decisiva per</span>
                  <div className="chips">
                    {decides.map((p) => (
                      <button key={p.id} type="button" className="chip" onClick={() => onPair(p.id)}>
                        {p.edible.name} o {p.lookalike.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {g.src && g.src.length > 0 && (
                <p className="fineprint">
                  Fonti:{" "}
                  {g.src.map((s, i) => (
                    <span key={s.url}>
                      {i > 0 && " · "}
                      <a href={s.url} target="_blank" rel="noreferrer">
                        {s.label}
                      </a>
                    </span>
                  ))}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      <section>
        <h3>Prove che non funzionano</h3>
        <p className="guide-short">Si sentono ancora nei boschi, ma non distinguono i funghi velenosi da quelli buoni. Molte intossicazioni nascono da qui.</p>
        <ul className="myths">
          {MYTHS.map((m) => (
            <li key={m.myth}>
              <s>{m.myth}</s>
              <span>
                {m.truth}
                {m.src && (
                  <>
                    {" "}
                    <a className="myth-src" href={m.src.url} target="_blank" rel="noreferrer">
                      {m.src.label}
                    </a>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="emergency">
        <h3>Se stai male dopo un pasto di funghi</h3>
        <ul className="bullets">
          {EMERGENCY.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
        {EMERGENCY.src && (
          <p className="fineprint">
            Fonti:{" "}
            {EMERGENCY.src.map((s, i) => (
              <span key={s.url}>
                {i > 0 && " · "}
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
              </span>
            ))}
          </p>
        )}
      </section>
    </div>
  );
}
