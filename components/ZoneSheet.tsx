"use client";

import type { Zone } from "@/lib/types";
import { useI18n } from "@/lib/i18n";
import { useDialog } from "./useLayer";

const RELIABILITY: Record<Zone["reliability"], { cls: string; text: string }> = {
  alta: { cls: "badge-good", text: "più fonti sulla specie, almeno una specialistica o un ritrovamento documentato" },
  media: { cls: "badge-warn", text: "una fonte attendibile sulla specie, oppure più episodi che documentano una raccolta intensa" },
  bassa: { cls: "muted", text: "fonte unica, debole o generica" },
};

export default function ZoneSheet({ zone: z, onClose, onTips }: { zone: Zone; onClose: () => void; onTips: () => void }) {
  const { t } = useI18n();
  const dialog = useDialog(onClose);
  const host = (() => {
    try {
      return new URL(z.source).hostname.replace(/^www\./, "");
    } catch {
      return z.source;
    }
  })();
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <article {...dialog} className="sheet glass" onClick={(e) => e.stopPropagation()} aria-label={z.name}>
        <header className="sheet-head">
          <div>
            <div className="eyebrow">
              {t("Zona nota")} · {z.province}
              {z.restricted && <span className="badge badge-danger inline">{t("raccolta limitata")}</span>}
            </div>
            <h2>{z.name}</h2>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label={t("Chiudi")}>
            ×
          </button>
        </header>

        <section>
          <dl className="dl">
            <dt>{t("Affidabilità")}</dt>
            <dd>
              <span className={`badge inline-badge ${RELIABILITY[z.reliability].cls}`}>{t(z.reliability)}</span> {t(RELIABILITY[z.reliability].text)}
            </dd>
            <dt>{t("Specie")}</dt>
            <dd>{z.species.length ? z.species.join(", ") : t("non indicate dalle fonti")}</dd>
            <dt>{t("Bosco")}</dt>
            <dd>{z.forest}</dd>
            <dt>{t("Quota")}</dt>
            <dd>{z.altitude}</dd>
            <dt>{t("Periodo")}</dt>
            <dd>{z.months}</dd>
          </dl>
        </section>

        <section>
          <h3>{t("Note e regole locali")}</h3>
          <p className="lead small-lead">{z.notes}</p>
          <p className="fineprint">
            {t("Fonte:")}{" "}
            <a href={z.source} target="_blank" rel="noreferrer">
              {host}
            </a>
            {t(
              '. "(stima)" indica dati non espliciti nella fonte; "ANEDDOTICO" un singolo ritrovamento. Prima di andare verifica sempre le regole del parco o dell\'Unione Montana.',
            )}
          </p>
        </section>

        <section>
          <a
            className="link-btn"
            href={`https://www.google.com/maps/search/?api=1&query=${z.lat},${z.lon}`}
            target="_blank"
            rel="noreferrer"
          >
            {t("Apri in Google Maps")}
          </a>{" "}
          ·{" "}
          <button className="link-btn" onClick={onTips}>
            {t("Come cercarli")}
          </button>
        </section>
      </article>
    </div>
  );
}
