"use client";

import { useRef, useState } from "react";
import { SYNDROMES, toxMark } from "@/lib/edibility";
import type { TestId } from "@/lib/fieldtests";
import { ALERTS, QUESTIONS, applies, candidates, openOptions, ranked, suspects, useful, wording, type Answers, type QuestionId } from "@/lib/idkey";
import { ID_CARDS } from "@/lib/idcards";
import { LOOKALIKE_PAIRS, thumbOf } from "@/lib/lookalikes";
import { EdibilityBadge, EdibilityIcon, SkullIcon } from "./Edibility";
import IdCardView from "./IdCardView";
import TestIcon from "./TestIcon";

const TOTAL = Object.keys(ID_CARDS).length;

/**
 * Chiave passo passo: si risponde a una domanda alla volta (o si salta) e restano i funghi compatibili, prima i
 * più pericolosi. Non dice mai che un fungo si può mangiare: porta alle prove delle coppie e all'ispettorato.
 */
export default function IdKeyView({
  answers,
  onAnswers,
  onPair,
  sheetFor,
  onGuide,
}: {
  answers: Answers;
  onAnswers: (a: Answers) => void;
  onPair: (pairId: string) => void;
  /** apre la scheda della specie o del fungo tossico, se c'è */
  sheetFor: (slug: string) => (() => void) | null;
  onGuide: (t: TestId) => void;
}) {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const resultRef = useRef<HTMLElement>(null);
  const left = candidates(answers);
  // si mostrano le domande già risposte e quelle che separano ancora i funghi rimasti
  const shown = QUESTIONS.filter((q) => answers[q.id] !== undefined || useful(q, left, answers));
  const next = shown.find((q) => answers[q.id] === undefined);
  const list = ranked(left);
  const deadly = list.filter((m) => m.edibility === "mortale");
  // un errore solo non deve far sparire un mortale
  const doubtful = ranked(suspects(answers));
  // sosia mortali delle coppie, quando dei funghi rimasti non ce n'è nessuno
  const twins = [
    ...new Map(
      LOOKALIKE_PAIRS.filter((p) => p.lookalike.edibility === "mortale" && left.includes(p.edible.slug) && !left.includes(p.lookalike.slug)).map((p) => [p.id, p] as const),
    ).values(),
  ];
  const alerts = ALERTS.filter((a) => a.when(answers));

  const answer = (q: QuestionId, v: string | undefined) => {
    const a: Answers = { ...answers, [q]: v };
    if (v === undefined) delete a[q];
    // cambiando la forma del fungo alcune domande non hanno più senso, e le loro risposte si tolgono
    if (q === "under")
      for (const other of QUESTIONS) {
        const x = a[other.id];
        if (x === undefined) continue;
        if (!applies(other, a) || (x !== "?" && !openOptions(other, [], a).some((o) => o.v === x))) delete a[other.id];
      }
    onAnswers(a);
    setOpenSlug(null);
  };

  return (
    <div className="idkey">
      <p className="lead">
        Rispondi a una domanda alla volta, oppure salta quelle che non sai: restano i funghi di Fungoscopio con quei caratteri, i più pericolosi per
        primi. Serve a capire che cosa controllare, non a decidere se si mangia.
      </p>

      {/* sempre in vista mentre si risponde: quanti ne restano e quanti mortali */}
      <div className="idkey-count" aria-live="polite">
        <span>
          <b>{left.length}</b> {left.length === 1 ? "fungo" : "funghi"} su {TOTAL}
          {deadly.length > 0 && (
            <span className="idkey-count-deadly">
              {" "}
              · <SkullIcon size={12} /> {deadly.length} {deadly.length === 1 ? "mortale" : "mortali"}
            </span>
          )}
          {doubtful.length > 0 && <span className="idkey-count-deadly"> · {doubtful.length} da non escludere</span>}
        </span>
        <button type="button" className="link-btn" onClick={() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          Vedi quali ↓
        </button>
      </div>

      <ol className="idkey-steps">
        {shown.map((q) => {
          const a = answers[q.id];
          const isNext = q === next;
          const opts = openOptions(q, left, answers);
          const { title, help } = wording(q, answers);
          return (
            <li key={q.id} className={`idkey-step${a !== undefined ? " is-done" : ""}${isNext ? " is-next" : ""}`}>
              <div className="idkey-q">
                <span className="idkey-icon">
                  <TestIcon test={q.test} />
                </span>
                <div>
                  <b>{title}</b>
                  {a === undefined || isNext ? (
                    <p>
                      {help}{" "}
                      <button type="button" className="link-btn" onClick={() => onGuide(q.test)}>
                        Come si fa
                      </button>
                    </p>
                  ) : null}
                </div>
                {a !== undefined && (
                  <button type="button" className="idkey-change" onClick={() => answer(q.id, undefined)} aria-label={`Cambia la risposta: ${title}`}>
                    {a === "?" ? "Saltata" : q.options.find((o) => o.v === a)?.label}
                    <span aria-hidden> ✎</span>
                  </button>
                )}
              </div>
              {a === undefined && (
                <div className="chips idkey-options">
                  {opts.map((o) => (
                    <button key={o.v} type="button" className="chip" onClick={() => answer(q.id, o.v)}>
                      {o.label} <span className="chip-hint">{o.n}</span>
                    </button>
                  ))}
                  <button type="button" className="chip idkey-skip" onClick={() => answer(q.id, "?")}>
                    Non lo so
                  </button>
                </div>
              )}
              {isNext && opts.some((o) => o.n === 0) && (
                <p className="fineprint" style={{ marginTop: 8 }}>
                  Il numero dice quanti dei funghi rimasti hanno quel carattere. Se vedi una cosa segnata 0, rispondi così lo stesso: può essere
                  un fungo che qui non c&apos;è, e gli avvisi ne tengono conto.
                </p>
              )}
            </li>
          );
        })}
      </ol>

      {alerts.map((al) => (
        <p key={al.text} className={`idkey-alert is-${al.level}`} role="alert">
          {al.level === "deadly" && <SkullIcon size={15} />}
          <span>{al.text}</span>
        </p>
      ))}

      <section ref={resultRef} className="idkey-result">
        <h3>
          {left.length === 0 ? "Nessun fungo" : left.length === 1 ? "Un solo fungo compatibile, non identificato" : `${left.length} funghi compatibili, non identificati`}
          <small> su {TOTAL}</small>
        </h3>
        {left.length === 0 && (
          <p className="idkey-empty">
            Nessun fungo di Fungoscopio ha tutti questi caratteri. Può essere una delle tante specie che qui non ci sono, oppure un carattere è stato
            letto male: torna indietro e salta le risposte incerte. Nel dubbio, lascialo nel bosco.
          </p>
        )}
        {deadly.length > 0 && (
          <p className="idkey-alert is-deadly">
            <SkullIcon size={15} />
            {left.length === 1 ? (
              <span>L&apos;unico fungo compatibile è mortale: {deadly[0].name}. Non raccoglierlo.</span>
            ) : (
              <span>
                Tra i funghi che restano {deadly.length === 1 ? "c'è un mortale" : `ci sono ${deadly.length} mortali`}: {deadly.map((m) => m.name).join(", ")}.
                Finché {deadly.length === 1 ? "resta" : "restano"} in elenco, non raccoglierlo.
              </span>
            )}
          </p>
        )}
        {doubtful.length > 0 && (
          <div className="idkey-alert is-deadly">
            <SkullIcon size={15} />
            <div>
              <b>Mortali da non escludere: basta una risposta letta male.</b> Una volva rimasta nel terreno, un anello caduto, un odore che senti in
              modo diverso. Ricontrolla prima di andare avanti:
              <ul className="idkey-doubt">
                {doubtful.map((m) => {
                  const open = sheetFor(m.slug);
                  return (
                    <li key={m.slug}>
                      {open ? (
                        <button type="button" className="link-btn" onClick={open}>
                          {m.name}
                        </button>
                      ) : (
                        m.name
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
        {left.length > 0 && left.length <= 5 && Object.keys(answers).length > 1 && (
          <div className="idkey-alert is-toxic">
            <span>
              <b>La chiave non dice che si può mangiare.</b> Porta tutto il raccolto, intero, all&apos;ispettorato micologico della ASL: il controllo è
              gratuito.
              {twins.map((p) => (
                <button key={p.id} type="button" className="link-btn idkey-twin" onClick={() => onPair(p.id)}>
                  {p.edible.name} o {p.lookalike.name}, mortale: le prove →
                </button>
              ))}
            </span>
          </div>
        )}
        <ul className="idkey-list">
          {list.map((m) => {
            const th = thumbOf(m.slug);
            const isOpen = openSlug === m.slug;
            const pairs = LOOKALIKE_PAIRS.filter((p) => p.edible.slug === m.slug || p.lookalike.slug === m.slug);
            const openSheet = sheetFor(m.slug);
            return (
              <li key={m.slug} className={`idkey-item is-${toxMark(m.edibility, m.syndrome) ?? (m.edibility === "commestibile" ? "plain" : "warn")}${isOpen ? " is-open" : ""}`}>
                <button type="button" className="idkey-item-head" onClick={() => setOpenSlug(isOpen ? null : m.slug)} aria-expanded={isOpen}>
                  {th ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={th.src} alt="" width={44} height={44} loading="lazy" decoding="async" />
                  ) : (
                    <span className="idkey-noimg" />
                  )}
                  <span className="idkey-item-name">
                    <b>
                      {/* niente spunta sui commestibili: qui il fungo non è identificato */}
                      {m.edibility !== "commestibile" && <EdibilityIcon edibility={m.edibility} syndrome={m.syndrome} size={13} />} {m.name}
                    </b>
                    <i>{m.scientific}</i>
                  </span>
                  <span className="idkey-item-tox">{m.syndrome ? SYNDROMES[m.syndrome].name.replace("Sindrome ", "") : m.edibility === "commestibile" ? "da controllare" : m.edibility}</span>
                </button>
                {isOpen && (
                  <div className="idkey-item-body">
                    {m.edibility !== "commestibile" && <EdibilityBadge edibility={m.edibility} syndrome={m.syndrome} />}
                    <IdCardView slug={m.slug} onGuide={onGuide} />
                    <div className="idkey-links">
                      {pairs.map((p) => (
                        <button key={p.id} type="button" className="link-btn" onClick={() => onPair(p.id)}>
                          Le prove: {p.edible.name} o {p.lookalike.name} →
                        </button>
                      ))}
                      {openSheet && (
                        <button type="button" className="link-btn" onClick={openSheet}>
                          La scheda completa →
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {Object.keys(answers).length > 0 && (
          <button type="button" className="pair-back idkey-reset" onClick={() => onAnswers({})}>
            Ricomincia
          </button>
        )}
        <p className="fineprint">
          La chiave contiene solo i {TOTAL} funghi delle schede di Fungoscopio: nei boschi del Piemonte ne crescono migliaia di specie. Un fungo che
          somiglia a uno di questi può essere un altro, anche velenoso. Prima di mangiarlo fallo controllare, gratis, all&apos;ispettorato micologico
          della ASL.
        </p>
      </section>
    </div>
  );
}
