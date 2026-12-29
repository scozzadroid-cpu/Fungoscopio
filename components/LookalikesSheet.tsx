"use client";

import { useEffect, useRef, useState } from "react";
import { SYNDROMES } from "@/lib/edibility";
import { TEST_GUIDES, WEIGHT_LABEL, type TestId } from "@/lib/fieldtests";
import type { Answers } from "@/lib/idkey";
import { GOLDEN_RULES, LOOKALIKE_PAIRS, pairPhotosOf, type LookalikePair, type Mushroom, type Photo } from "@/lib/lookalikes";
import { GROUPS, SPECIES, speciesOf, type SpeciesGroupId } from "@/lib/species";
import { toxicMushrooms } from "@/lib/toxic";
import { EdibilityBadge, EdibilityIcon, ToxicityLegend, TwinsIcon, WarningIcon } from "./Edibility";
import FieldTestsView from "./FieldTestsView";
import IdKeyView from "./IdKeyView";
import SearchBox, { matches } from "./SearchBox";
import TestIcon from "./TestIcon";
import { useDialog, useLayer } from "./useLayer";

export type Zoom = { photo: Photo; mushroom: Pick<Mushroom, "name" | "scientific"> };
type Filter = SpeciesGroupId | "tutti";
/** coppie a confronto, le prove sul campo, la chiave passo passo */
export type LookalikesView = "coppie" | "prove" | "chiave";

const VIEWS: { id: LookalikesView; label: string; short: string }[] = [
  { id: "coppie", label: "Coppie a confronto", short: "Coppie" },
  { id: "prove", label: "Le prove sul campo", short: "Le prove" },
  { id: "chiave", label: "Che fungo è? Passo passo", short: "Passo passo" },
];
const GUIDE_NAME = Object.fromEntries(TEST_GUIDES.map((g) => [g.id, g.name])) as Record<TestId, string>;

/** Funghi che hanno una scheda nella pagina dei funghi tossici. */
const TOXIC_SLUGS = new Set(toxicMushrooms().map((t) => t.slug));

/**
 * Falsi amici: prima si sceglie la coppia da un elenco con le due foto affiancate, poi si apre il confronto completo
 * con le prove in ordine. Con `pair` la scheda si apre direttamente su quella coppia. Le altre due viste spiegano
 * come si fanno le prove e guidano passo passo dai caratteri ai funghi compatibili.
 */
export default function LookalikesSheet({
  group: initial,
  pair: initialPair,
  view: initialView,
  answers,
  onAnswers,
  onToxic,
  onSpecies,
  onClose,
}: {
  group: SpeciesGroupId;
  pair?: string;
  view?: LookalikesView;
  /** risposte della chiave passo passo, tenute da chi apre la scheda */
  answers: Answers;
  onAnswers: (a: Answers) => void;
  /** `from`: la vista e la coppia aperte, per tornarci quando si chiude la scheda */
  onToxic: (slug: string, from: { view: LookalikesView; pair?: string }) => void;
  onSpecies: (id: string, from: { view: LookalikesView; pair?: string }) => void;
  onClose: () => void;
}) {
  const start = LOOKALIKE_PAIRS.find((p) => p.id === initialPair);
  const [view, setView] = useState<LookalikesView>(start ? "coppie" : (initialView ?? "coppie"));
  const [filter, setFilter] = useState<Filter>(start?.group ?? (LOOKALIKE_PAIRS.some((p) => p.group === initial) ? initial : "tutti"));
  const [openId, setOpenId] = useState<string | null>(start?.id ?? null);
  const [query, setQuery] = useState("");
  const [zoom, setZoom] = useState<Zoom | null>(null);
  const [guide, setGuide] = useState<TestId | null>(null);
  const dialog = useDialog(view === "coppie" && openId ? () => setOpenId(null) : onClose);
  const sheetRef = dialog.ref;

  const pairs = filter === "tutti" ? LOOKALIKE_PAIRS : LOOKALIKE_PAIRS.filter((p) => p.group === filter);
  const groups = GROUPS.filter((g) => LOOKALIKE_PAIRS.some((p) => p.group === g.id));
  const k = openId ? pairs.findIndex((p) => p.id === openId) : -1;
  const pair = k >= 0 ? pairs[k] : null;
  // la ricerca guarda in tutti i gruppi: chi cerca "chiodino" non deve prima indovinare la scheda giusta
  const listed = query
    ? LOOKALIKE_PAIRS.filter((p) => matches(query, p.edible.name, p.edible.scientific, p.lookalike.name, p.lookalike.scientific))
    : pairs;

  // a ogni cambio di vista si riparte dall'alto della scheda; la guida di una prova scorre fino a sé
  useEffect(() => {
    const sheet = sheetRef.current;
    if (view !== "prove" || !guide) sheet?.scrollTo({ top: 0 });
    // il pulsante toccato può essere sparito con la vista di prima: il fuoco resta nella scheda
    if (document.activeElement === document.body) sheet?.focus({ preventScroll: true });
  }, [openId, filter, view, guide, sheetRef]);

  const open = (p: LookalikePair) => {
    // aperta da una ricerca, la coppia si sfoglia insieme al suo gruppo
    if (!pairs.includes(p)) setFilter(p.group);
    setOpenId(p.id);
  };
  const openPair = (id: string) => {
    const p = LOOKALIKE_PAIRS.find((x) => x.id === id)!;
    setFilter(p.group);
    setOpenId(id);
    setView("coppie");
  };
  const openGuide = (t: TestId) => {
    setGuide(t);
    setView("prove");
  };
  const here = { view, pair: view === "coppie" ? (openId ?? undefined) : undefined };
  const sheetFor = (slug: string) =>
    speciesOf(slug) ? () => onSpecies(speciesOf(slug)!.id, here) : TOXIC_SLUGS.has(slug) ? () => onToxic(slug, here) : null;

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <article {...dialog} className="sheet glass" onClick={(e) => e.stopPropagation()} aria-label="Falsi amici">
        <header className="sheet-head">
          <div>
            <h2>Falsi amici</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Chiudi">
            ×
          </button>
        </header>

        <nav className="sheet-views" aria-label="Sezioni">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              className={v.id === view ? "is-on" : undefined}
              aria-current={v.id === view}
              onClick={() => {
                setView(v.id);
                setGuide(null);
                if (v.id === "coppie") setOpenId(null);
              }}
            >
              {v.id === "coppie" ? <TwinsIcon size={15} /> : <TestIcon test={v.id === "prove" ? "sporata" : "sotto"} size={15} />}
              <span className="sheet-view-long">{v.label}</span>
              <span className="sheet-view-short">{v.short}</span>
            </button>
          ))}
        </nav>

        {view === "prove" ? (
          <FieldTestsView focus={guide} onPair={openPair} />
        ) : view === "chiave" ? (
          <IdKeyView answers={answers} onAnswers={onAnswers} onPair={openPair} sheetFor={sheetFor} onGuide={openGuide} />
        ) : pair ? (
          <>
            <button className="pair-back" onClick={() => setOpenId(null)}>
              <span aria-hidden>←</span> Tutti i sosia
            </button>
            <PairDetail pair={pair} onZoom={setZoom} onToxic={(slug) => onToxic(slug, here)} onGuide={openGuide} />
            <nav className="pair-nav" aria-label="Altre coppie">
              {k > 0 ? (
                <button onClick={() => setOpenId(pairs[k - 1].id)}>
                  <span aria-hidden>‹</span>
                  <span>
                    <small>Precedente</small>
                    {pairs[k - 1].edible.name} o {pairs[k - 1].lookalike.name}
                  </span>
                </button>
              ) : (
                <span />
              )}
              {k < pairs.length - 1 && (
                <button className="is-next" onClick={() => setOpenId(pairs[k + 1].id)}>
                  <span>
                    <small>Successivo</small>
                    {pairs[k + 1].edible.name} o {pairs[k + 1].lookalike.name}
                  </span>
                  <span aria-hidden>›</span>
                </button>
              )}
            </nav>
          </>
        ) : (
          <>
            <p className="lead">
              Trova il fungo che vuoi raccogliere e guarda con cosa si confonde. Tocca una coppia per il confronto completo e le prove da fare, in
              ordine.
            </p>

            <SearchBox value={query} onChange={setQuery} placeholder="Cerca un fungo, per esempio chiodino" />

            {!query && (
              <nav className="tabs pair-tabs" aria-label="Gruppo">
                <button className={`tab${filter === "tutti" ? " is-on" : ""}`} onClick={() => setFilter("tutti")} aria-current={filter === "tutti"}>
                  Tutti <span className="tab-count">{LOOKALIKE_PAIRS.length}</span>
                </button>
                {groups.map((g) => (
                  <button key={g.id} className={`tab${g.id === filter ? " is-on" : ""}`} onClick={() => setFilter(g.id)} aria-current={g.id === filter}>
                    <i style={{ background: g.color }} />
                    {g.label} <span className="tab-count">{LOOKALIKE_PAIRS.filter((p) => p.group === g.id).length}</span>
                  </button>
                ))}
              </nav>
            )}

            {listed.length === 0 && <p className="sheet-empty">Nessuna coppia con «{query}». Prova con il nome scientifico o con un altro nome comune.</p>}
            <ul className="pair-cards">
              {listed.map((p) => (
                <li key={p.id}>
                  <PairCard pair={p} onOpen={() => open(p)} />
                </li>
              ))}
            </ul>

            <ToxicityLegend />

            <section>
              <h3>Regole d&apos;oro</h3>
              <ul className="bullets">
                {GOLDEN_RULES.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              <p className="fineprint">Foto da Wikimedia Commons: autore e licenza sono indicati su ogni immagine.</p>
            </section>
          </>
        )}
      </article>

      {zoom && <PhotoZoom zoom={zoom} onClose={() => setZoom(null)} />}
    </div>
  );
}

/** Foto ingrandite aperte: in sviluppo React monta l'effetto due volte e la voce della cronologia va tenuta. */
let openZooms = 0;

/**
 * Foto a tutto schermo con didascalia e crediti. Aggiunge una voce alla cronologia, così il tasto Indietro del
 * telefono chiude la foto invece di uscire dall'app.
 */
export function PhotoZoom({ zoom, onClose }: { zoom: Zoom; onClose: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  useLayer(boxRef, onClose);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    openZooms++;
    let popped = false;
    if (!history.state?.photoZoom) history.pushState({ ...history.state, photoZoom: true }, "");
    const onPop = () => {
      popped = true;
      closeRef.current();
    };
    window.addEventListener("popstate", onPop);
    return () => {
      openZooms--;
      window.removeEventListener("popstate", onPop);
      // chiusa con la ×, con Esc o toccando fuori: si toglie la voce aggiunta, se intanto non se n'è aperta un'altra
      setTimeout(() => {
        if (!popped && openZooms === 0 && history.state?.photoZoom) history.back();
      });
    };
  }, []);
  return (
    <div
      ref={boxRef}
      className="zoom"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      role="dialog"
      aria-modal
      aria-label={zoom.photo.alt}
      tabIndex={-1}
    >
      <figure onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={zoom.photo.src} width={zoom.photo.width} height={zoom.photo.height} alt={zoom.photo.alt} />
        <figcaption>
          <b>{zoom.mushroom.name}</b>
          <span>
            {zoom.mushroom.scientific && (
              <>
                <i>{zoom.mushroom.scientific}</i> ·{" "}
              </>
            )}
            {zoom.photo.alt}
          </span>
          <Credit photo={zoom.photo} />
        </figcaption>
        <button className="icon-btn zoom-close" onClick={onClose} aria-label="Chiudi foto">
          ×
        </button>
      </figure>
    </div>
  );
}

/** Voce dell'elenco: le due foto affiancate, il buono a sinistra e il sosia a destra. */
function PairCard({ pair: p, onOpen }: { pair: LookalikePair; onOpen: () => void }) {
  return (
    <button className="pair-card" onClick={onOpen} aria-label={`Confronta ${p.edible.name} e ${p.lookalike.name}`}>
      <span className="pair-card-photos">
        <Thumb mushroom={p.edible} />
        <span className="pair-card-vs" aria-hidden>
          o
        </span>
        <Thumb mushroom={p.lookalike} />
      </span>
      <span className="pair-card-names">
        {/* verde solo se si mangia: a sinistra può stare anche un fungo tossico da crudo o allucinogeno */}
        <span className={p.edible.edibility === "commestibile" ? "is-ok" : p.edible.edibility === "allucinogeno" ? "tox-psychoactive" : "tox-toxic"}>
          <EdibilityIcon edibility={p.edible.edibility} size={13} />
          <b>{p.edible.name}</b>
        </span>
        <span className="is-bad">
          <EdibilityIcon edibility={p.lookalike.edibility} syndrome={p.lookalike.syndrome} size={13} />
          <b>{p.lookalike.name}</b>
        </span>
      </span>
      <span className="pair-card-risk">{p.lookalike.syndrome ? SYNDROMES[p.lookalike.syndrome].name : p.lookalike.edibility}</span>
    </button>
  );
}

function Thumb({ mushroom: m }: { mushroom: Mushroom }) {
  const photos = pairPhotosOf(m);
  const ph = photos.find((x) => x.view === "insieme") ?? photos[0];
  return (
    <span className={`pair-thumb ${m.edibility === "commestibile" ? "is-ok" : "is-bad"}`}>
      {ph ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ph.src} alt="" loading="lazy" decoding="async" />
      ) : (
        <span className="pair-thumb-empty">{m.name}</span>
      )}
    </span>
  );
}

function PairDetail({
  pair: p,
  onZoom,
  onToxic,
  onGuide,
}: {
  pair: LookalikePair;
  onZoom: (z: Zoom) => void;
  onToxic: (slug: string) => void;
  onGuide: (t: TestId) => void;
}) {
  return (
    <section className="pair">
      <h3 className="pair-title">
        {p.edible.name} <em>o</em> {p.lookalike.name}?
      </h3>
      <div className="pair-grid">
        <Column mushroom={p.edible} onZoom={onZoom} />
        <Column mushroom={p.lookalike} onZoom={onZoom} />
      </div>
      <p className="pair-quick">
        <b>Il controllo più rapido</b>
        {p.quick}
      </p>
      <h4 className="pair-sub">Le prove, in ordine</h4>
      <ol className="pair-tests">
        {p.tests.map((t, i) => (
          <li key={i} className={`pair-test is-${t.weight}`}>
            <div className="pair-test-head">
              <button type="button" className="pair-test-name" onClick={() => onGuide(t.test)} title="Come si fa questa prova">
                <TestIcon test={t.test} />
                {GUIDE_NAME[t.test]}
              </button>
              <span className={`weight is-${t.weight}`}>{WEIGHT_LABEL[t.weight]}</span>
            </div>
            <p className="pair-test-do">{t.do}</p>
            <div className="pair-test-res">
              <p className="is-ok">
                <small>{p.edible.name}</small>
                {t.edible}
              </p>
              <p className="is-bad">
                <small>{p.lookalike.name}</small>
                {t.lookalike}
              </p>
            </div>
          </li>
        ))}
      </ol>
      {p.traps.length > 0 && (
        <div className="pair-traps" role="note">
          <b>
            <WarningIcon size={13} /> Quando le prove ingannano
          </b>
          <ul className="bullets">
            {p.traps.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
      <h4 className="pair-sub">Tutti i caratteri</h4>
      <table className="pair-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">Carattere</span>
            </th>
            <th scope="col">{p.edible.name}</th>
            <th scope="col">{p.lookalike.name}</th>
          </tr>
        </thead>
        <tbody>
          {p.traits.map((t) => (
            <tr key={t.label}>
              <th scope="row">{t.label}</th>
              <td>{t.edible}</td>
              <td>{t.lookalike}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="pair-risk">
        <EdibilityBadge edibility={p.lookalike.edibility} syndrome={p.lookalike.syndrome} />{" "}
        {p.lookalike.syndrome && <b className="pair-syndrome">{SYNDROMES[p.lookalike.syndrome].name}.</b>} {p.risk}
      </p>
      {TOXIC_SLUGS.has(p.lookalike.slug) && (
        <button className="link-btn pair-toxic-link" onClick={() => onToxic(p.lookalike.slug)}>
          {p.lookalike.name}: la scheda completa tra i funghi tossici →
        </button>
      )}
    </section>
  );
}

function Column({ mushroom: m, onZoom }: { mushroom: Mushroom; onZoom: (z: Zoom) => void }) {
  const photos = pairPhotosOf(m);
  return (
    <div className={`pair-col ${m.edibility === "commestibile" ? "is-ok" : "is-bad"}`}>
      <div className="pair-name">
        <EdibilityBadge edibility={m.edibility} syndrome={m.syndrome} />
        <b>{m.name}</b>
        <i>{m.scientific}</i>
        {m.syndrome && <span className="pair-syndrome">{SYNDROMES[m.syndrome].name}</span>}
      </div>
      {photos.length === 0 && <div className="pair-photo is-empty">foto non disponibile</div>}
      {photos.map((ph) => (
        <figure key={ph.src} className="pair-photo">
          <button onClick={() => onZoom({ photo: ph, mushroom: m })} aria-label={`Ingrandisci: ${ph.alt}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ph.src} width={ph.width} height={ph.height} alt={ph.alt} loading="lazy" decoding="async" />
          </button>
          <figcaption>
            <span>{ph.view === "insieme" ? "Intero" : "Il dettaglio"}</span>
            <Credit photo={ph} />
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export function Credit({ photo }: { photo: Photo }) {
  return (
    <span className="credit">
      <a href={photo.source} target="_blank" rel="noreferrer">
        {photo.author || "Wikimedia Commons"}
      </a>
      {" · "}
      {photo.licenseUrl ? (
        <a href={photo.licenseUrl} target="_blank" rel="noreferrer">
          {photo.license}
        </a>
      ) : (
        photo.license
      )}
    </span>
  );
}
