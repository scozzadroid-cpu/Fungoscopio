"use client";

import { useEffect, useMemo, useState } from "react";
import { SYNDROMES, type SyndromeId, type ToxMark } from "@/lib/edibility";
import { ID_CARDS } from "@/lib/idcards";
import { photosOf } from "@/lib/lookalikes";
import { TOXIC_SECTIONS, onMap, pairsWith, sectionOf, toxicMushrooms, type ToxicMushroom } from "@/lib/toxic";
import { TOXINS, TOXIN_ORDER, toxinsOf } from "@/lib/toxins";
import { ToxinBody, ToxinDetails } from "./ToxinView";
import { PickingLaw, EdibilityBadge, EdibilityIcon, SkullIcon, ToxicityLegend, WarningIcon, WizardHatIcon } from "./Edibility";
import IdCardView from "./IdCardView";
import { Credit, PhotoZoom, type Zoom } from "./LookalikesSheet";
import SearchBox, { matches } from "./SearchBox";
import { useDialog } from "./useLayer";

type Filter = ToxMark | "tutti";

const SECTION_ICON: Record<ToxMark, typeof SkullIcon> = { deadly: SkullIcon, psychoactive: WizardHatIcon, toxic: WarningIcon };

/**
 * Funghi tossici: solo quelli velenosi anche cotti, divisi in mortali, allucinogeni e tossici,
 * con come riconoscerli e i falsi amici in cui compaiono. Con `focus` si apre sulla scheda di quel fungo.
 */
export default function ToxicSheet({
  focus,
  onPair,
  onSpecies,
  onClose,
}: {
  focus?: string;
  onPair: (id: string) => void;
  onSpecies: (id: string) => void;
  onClose: () => void;
}) {
  const all = useMemo(toxicMushrooms, []);
  const [filter, setFilter] = useState<Filter>("tutti");
  const [query, setQuery] = useState("");
  const [zoom, setZoom] = useState<Zoom | null>(null);
  const dialog = useDialog(onClose);

  // aperta dai falsi amici: si scende alla scheda del fungo
  useEffect(() => {
    if (focus) document.getElementById(`tox-${focus}`)?.scrollIntoView({ block: "start" });
  }, [focus]);

  const shown = all.filter(
    (t) =>
      (query || filter === "tutti" || sectionOf(t) === filter) &&
      matches(
        query,
        t.name,
        t.scientific,
        SYNDROMES[t.syndrome].name,
        ...toxinsOf(t.slug, t.edibility, t.syndrome).map((x) => x.name),
        ...pairsWith(t.slug).map((p) => p.edible.name),
      ),
  );
  const syndromes = [...new Set(all.map((t) => t.syndrome))] as SyndromeId[];

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <article {...dialog} className="sheet glass" onClick={(e) => e.stopPropagation()} aria-label="Funghi tossici">
        <header className="sheet-head">
          <div>
            <h2>Funghi tossici</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Chiudi">
            ×
          </button>
        </header>

        <p className="lead">
          I funghi velenosi anche cotti che si incontrano in Piemonte: come riconoscerli, dove crescono e con quali funghi buoni si
          confondono. Imparali prima dei commestibili.
        </p>
        <p className="tox-emergency" role="note">
          <SkullIcon size={16} />
          <span>
            Malessere dopo un pasto di funghi: chiama il <a href="tel:112">112</a> o il Centro Antiveleni di Niguarda,{" "}
            <a href="tel:+390266101029">02 6610 1029</a>. Conserva avanzi e scarti di pulizia: servono a capire quale fungo era.
          </span>
        </p>

        <SearchBox value={query} onChange={setQuery} placeholder="Cerca: Amanita, chiodino, muscarina…" />

        {!query && (
          <nav className="tabs pair-tabs" aria-label="Pericolo">
            <button className={`tab${filter === "tutti" ? " is-on" : ""}`} onClick={() => setFilter("tutti")} aria-current={filter === "tutti"}>
              Tutti <span className="tab-count">{all.length}</span>
            </button>
            {TOXIC_SECTIONS.map((s) => {
              const Icon = SECTION_ICON[s.mark];
              return (
                <button
                  key={s.mark}
                  className={`tab tox-tab tox-${s.mark}${filter === s.mark ? " is-on" : ""}`}
                  onClick={() => setFilter(s.mark)}
                  aria-current={filter === s.mark}
                >
                  <Icon size={13} />
                  <span>{s.label}</span> <span className="tab-count">{all.filter((t) => sectionOf(t) === s.mark).length}</span>
                </button>
              );
            })}
          </nav>
        )}

        {shown.length === 0 && <p className="sheet-empty">Nessun fungo tossico con «{query}».</p>}
        {TOXIC_SECTIONS.map((s) => {
          const list = shown.filter((t) => sectionOf(t) === s.mark);
          if (!list.length) return null;
          return (
            <section key={s.mark} className="tox-section" aria-label={s.label}>
              <h3 className={`tox-${s.mark}`}>
                {s.label} <span className="tab-count">{list.length}</span>
              </h3>
              {s.mark === "psychoactive" && (
                <p className="picking-law is-banned">
                  <b>Con la psilocibina: raccolta vietata, anche con il patentino.</b> Psilocibina, psilocina e i funghi del genere Psilocybe sono nella
                  tabella I degli stupefacenti (DPR 309/1990): coglierli vuol dire detenerli, e il titolo di raccolta della Regione non dà questo permesso.
                  L&apos;ovolo malefico e le altre amanite di questa sezione non sono in quella tabella, ma sono tossici: lasciali nel bosco.
                </p>
              )}
              {list.map((t) => (
                <ToxicCard key={t.slug} t={t} onZoom={setZoom} onPair={onPair} onSpecies={onSpecies} />
              ))}
            </section>
          );
        })}

        <ToxicityLegend />

        <section aria-label="Le sostanze">
          <h3>Le sostanze</h3>
          <p className="fineprint">
            Cosa fanno nel corpo le tossine dei funghi e le sostanze degli allucinogeni, se la cottura le distrugge e cosa si fa. Fonti: guida
            della Regione Piemonte (Sitta e colleghi, 2021), Ministero della Salute e CAV Niguarda, Tox Info Suisse, Samorini (1989 e 1992)
            per gli allucinogeni italiani.
          </p>
          {TOXIN_ORDER.map((id) => {
            const t = TOXINS[id];
            return (
              <details key={id} className="toxin-details toxin-entry">
                <summary>{t.name}</summary>
                <p className="toxin-where">{t.where}</p>
                <ToxinBody t={t} />
              </details>
            );
          })}
        </section>
        <section>
          <h3>Le sindromi</h3>
          <dl className="tox-syndromes">
            {syndromes.map((id) => (
              <div key={id}>
                <dt>{SYNDROMES[id].name}</dt>
                <dd>{SYNDROMES[id].symptoms}</dd>
              </div>
            ))}
          </dl>
          <p className="fineprint">
            Chiodino, spugnola, tignosa vinata, boleto dal piede rosso, pé bleu e fungo solfo sono tossici solo crudi o poco cotti: li trovi nei falsi amici e nelle loro schede. Foto
            da Wikimedia Commons: autore e licenza sono indicati su ogni immagine.
          </p>
        </section>
      </article>

      {zoom && <PhotoZoom zoom={zoom} onClose={() => setZoom(null)} />}
    </div>
  );
}

function ToxicCard({
  t,
  onZoom,
  onPair,
  onSpecies,
}: {
  t: ToxicMushroom;
  onZoom: (z: Zoom) => void;
  onPair: (id: string) => void;
  onSpecies: (id: string) => void;
}) {
  const photos = photosOf(t.slug);
  const pairs = pairsWith(t.slug);
  return (
    <article id={`tox-${t.slug}`} className={`tox-card is-${sectionOf(t)}`}>
      <div className="tox-card-photos">
        {photos.length === 0 && <div className="pair-photo is-empty">foto non disponibile</div>}
        {photos.map((ph) => (
          <figure key={ph.src} className="pair-photo">
            <button onClick={() => onZoom({ photo: ph, mushroom: t })} aria-label={`Ingrandisci: ${ph.alt}`}>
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
      <div className="tox-card-body">
        <header className="tox-card-head">
          <h4>
            <span className={`tox-${sectionOf(t)}`}>
              <EdibilityIcon edibility={t.edibility} syndrome={t.syndrome} size={15} />
            </span>
            {t.name}
          </h4>
          <i>{t.scientific}</i>
          <div className="tox-card-badges">
            <EdibilityBadge edibility={t.edibility} syndrome={t.syndrome} />
            <span className="pair-syndrome">{SYNDROMES[t.syndrome].name}</span>
          </div>
        </header>
        <p className="tox-card-summary">{t.summary}</p>
        <PickingLaw scientific={t.scientific} syndrome={t.syndrome} />
        <h5>Come riconoscerlo</h5>
        <ul className="bullets">
          {t.id.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <dl className="dl">
          <dt>Dove</dt>
          <dd>{t.habitat}</dd>
          <dt>Quando</dt>
          <dd>{t.season}</dd>
        </dl>
        <ToxinDetails toxins={toxinsOf(t.slug, t.edibility, t.syndrome)} />
        {ID_CARDS[t.slug] && (
          <details className="tox-card-idcard">
            <summary>Carta d&apos;identità: sporata, taglio, odore</summary>
            <IdCardView slug={t.slug} />
          </details>
        )}
        {(pairs.length > 0 || onMap(t.slug)) && (
          <div className="tox-card-links">
            {pairs.length > 0 && <span className="tox-card-links-label">Si confonde con</span>}
            {pairs.map((p) => {
              const other = p.lookalike.slug === t.slug ? p.edible : p.lookalike;
              return (
                <button key={p.id} className="chip" onClick={() => onPair(p.id)} title={`Confronta ${p.edible.name} e ${p.lookalike.name}`}>
                  <EdibilityIcon edibility={other.edibility} syndrome={other.syndrome} size={12} />
                  {other.name}
                </button>
              );
            })}
            {onMap(t.slug) && (
              <button className="link-btn" onClick={() => onSpecies(t.slug)}>
                Scheda e mappa →
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
