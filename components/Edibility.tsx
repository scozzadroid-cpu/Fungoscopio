import type { JSX } from "react";
import { pickingLaw, SYNDROMES, toxMark, toxMarks, type Edibility, type SyndromeId, type ToxMark } from "@/lib/edibility";
import { toxinsOf } from "@/lib/toxins";
import { ToxinDetails } from "./ToxinView";

/** Teschio: può uccidere. */
export function SkullIcon({ size = 12 }: { size?: number }) {
  return (
    <svg className="tox-icon" width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M8 1.2C4.6 1.2 2.2 3.6 2.2 6.8c0 1.8.8 3.3 2 4.2v1.5c0 .7.5 1.2 1.2 1.2h.5v-1.4h1.2v1.4h1.8v-1.4h1.2v1.4h.5c.7 0 1.2-.5 1.2-1.2V11c1.2-.9 2-2.4 2-4.2 0-3.2-2.4-5.6-5.8-5.6ZM4.05 7.3a1.55 1.55 0 1 0 3.1 0 1.55 1.55 0 1 0-3.1 0Zm4.8 0a1.55 1.55 0 1 0 3.1 0 1.55 1.55 0 1 0-3.1 0ZM8 9.3l-.75 1.5h1.5Z"
      />
    </svg>
  );
}

/** Cappello da mago Merlino: allucinogeno (psilocibina, psilocina, muscimolo). */
export function WizardHatIcon({ size = 12 }: { size?: number }) {
  return (
    <svg className="tox-icon" width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M4 12.2 7.4 3.8C7.9 2.5 9.1 1.5 10.5 1.4c1-.1 1.9.4 2.4 1.2-.9-.3-1.9-.1-2.5.6-.5.6-.6 1.4-.4 2.2l2 6.8c-1.1.4-2.5.6-4 .6s-2.9-.2-4-.6ZM8.3 6.9l.45 1.15 1.15.45-1.15.45-.45 1.15-.45-1.15-1.15-.45 1.15-.45Zm1.25-2.1.25.6.6.25-.6.25-.25.6-.25-.6-.6-.25.6-.25ZM4.7 10.4c2 .65 4.6.65 6.7 0l.2.75c-2.15.7-4.95.7-7.1 0Z"
      />
      <path d="M.9 13.5c0-1.1 3.2-1.9 7.1-1.9s7.1.8 7.1 1.9-3.2 1.6-7.1 1.6S.9 14.6.9 13.5Z" />
    </svg>
  );
}

/** Triangolo di pericolo: tossico, di norma non mortale. */
export function WarningIcon({ size = 12 }: { size?: number }) {
  return (
    <svg className="tox-icon" width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden>
      <path
        fillRule="evenodd"
        d="M6.6 2.3c.6-1.1 2.2-1.1 2.8 0l5.4 9.7c.6 1.1-.2 2.4-1.4 2.4H2.6c-1.2 0-2-1.3-1.4-2.4l5.4-9.7ZM7.2 5.6h1.6l-.25 4.6h-1.1L7.2 5.6Zm-.05 6.3a.85.85 0 1 0 1.7 0 .85.85 0 1 0-1.7 0Z"
      />
    </svg>
  );
}

/** Due funghi quasi uguali: i falsi amici. */
export function TwinsIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6.4 8.2a4.3 3.9 0 0 1 8.6 0Z" />
      <path d="M9.6 8.2v4.5a1.1 1.1 0 0 0 2.2 0V8.2" />
      <path d="M1 10.6a2.9 2.6 0 0 1 5.8 0Z" />
      <path d="M3.1 10.6v2.4a.8.8 0 0 0 1.6 0v-2.4" />
    </svg>
  );
}

const MARK_ICON: Record<ToxMark, (p: { size?: number }) => JSX.Element> = {
  deadly: SkullIcon,
  psychoactive: WizardHatIcon,
  toxic: WarningIcon,
};

export function EdibilityIcon({ edibility, syndrome, size }: { edibility: Edibility; syndrome?: SyndromeId; size?: number }) {
  const marks = toxMarks(edibility, syndrome);
  if (marks.length === 1) {
    const Icon = MARK_ICON[marks[0]];
    return <Icon size={size} />;
  }
  // più contrassegni: ognuno col suo colore
  if (marks.length > 1)
    return (
      <span className="tox-trail">
        {marks.map((m) => {
          const Icon = MARK_ICON[m];
          return (
            <span key={m} className={`tox-${m}`}>
              <Icon size={size} />
            </span>
          );
        })}
      </span>
    );
  return <span aria-hidden>{edibility === "commestibile" ? "✓" : "!"}</span>;
}

const MARK_BADGE: Record<ToxMark, string> = { deadly: "badge-deadly", psychoactive: "badge-psycho", toxic: "badge-serious" };

export function EdibilityBadge({ edibility, syndrome }: { edibility: Edibility; syndrome?: SyndromeId }) {
  const mark = toxMark(edibility, syndrome);
  const cls = mark ? MARK_BADGE[mark] : edibility === "commestibile" ? "badge-good" : "badge-warn";
  return (
    <span className={`badge inline-badge ${cls}`} title={syndrome ? SYNDROMES[syndrome].name : undefined}>
      <EdibilityIcon edibility={edibility} syndrome={syndrome} /> {edibility}
      {mark === "psychoactive" && edibility !== "allucinogeno" && ", allucinogeno"}
    </span>
  );
}

/** Solo l'icona colorata, accanto a un nome (menu delle specie, schede, pannello della zona). */
export function ToxTrail({ edibility, syndrome, size = 13 }: { edibility: Edibility; syndrome?: SyndromeId; size?: number }) {
  const marks = toxMarks(edibility, syndrome);
  if (!marks.length) return null;
  return (
    <span className={`select-tox tox-${marks[0]}`} title={syndrome ? `${edibility} · ${SYNDROMES[syndrome].name}` : edibility}>
      <EdibilityIcon edibility={edibility} syndrome={syndrome} size={size} />
    </span>
  );
}

/** Allucinogeni: se la raccolta è vietata, e perché il titolo di raccolta non basta. */
export function PickingLaw({ scientific, syndrome }: { scientific: string; syndrome?: SyndromeId }) {
  const law = pickingLaw(scientific, syndrome);
  if (!law) return null;
  return (
    <p className={`picking-law${law.banned ? " is-banned" : ""}`}>
      <b>{law.title}.</b> {law.text}
    </p>
  );
}

/** Riquadro in evidenza per le specie tossiche: sindrome, sintomi e avvertenze. */
export function ToxicityPanel({
  edibility,
  syndrome,
  warning,
  slug,
  scientific = "",
}: {
  edibility: Edibility;
  syndrome?: SyndromeId;
  warning?: string;
  /** id della specie: mostra le sostanze tossiche */
  slug?: string;
  scientific?: string;
}) {
  if (!syndrome && !warning) return null;
  const s = syndrome ? SYNDROMES[syndrome] : null;
  return (
    <div className={`tox-panel is-${toxMark(edibility, syndrome) ?? "toxic"}`} role="note">
      <span className="tox-panel-icon">
        <EdibilityIcon edibility={edibility} syndrome={syndrome} size={26} />
      </span>
      <div>
        <div className="tox-panel-head">
          <EdibilityBadge edibility={edibility} syndrome={syndrome} />
          {s && <b>{s.name}</b>}
        </div>
        {s && <p>{s.symptoms}</p>}
        <PickingLaw scientific={scientific} syndrome={syndrome} />
        {warning && <p className="tox-warning">{warning}</p>}
        {slug && <ToxinDetails toxins={toxinsOf(slug, edibility, syndrome)} />}
      </div>
    </div>
  );
}

/** Legenda delle icone di tossicità. */
export function ToxicityLegend() {
  return (
    <p className="tox-legend">
      <span className="tox-deadly">
        <SkullIcon size={13} /> mortale
      </span>
      <span className="tox-psychoactive">
        <WizardHatIcon size={13} /> allucinogeno: psilocibina, psilocina, muscimolo
      </span>
      <span className="tox-toxic">
        <WarningIcon size={13} /> tossico
      </span>
    </p>
  );
}
