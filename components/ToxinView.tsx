import type { Toxin } from "@/lib/toxins";

/** Una sostanza tossica spiegata: cosa fa, cottura, quando arriva, cosa si fa. */
export function ToxinBody({ t }: { t: Toxin }) {
  return (
    <dl className="toxin-dl">
      <dt>Cosa fa</dt>
      <dd>{t.how}</dd>
      <dt>Cottura</dt>
      <dd>{t.cooking}</dd>
      <dt>Quando</dt>
      <dd>{t.onset}</dd>
      <dt>Cosa fare</dt>
      <dd>{t.care}</dd>
    </dl>
  );
}

/** Le sostanze di un fungo, chiuse: si aprono con un tocco. */
export function ToxinDetails({ toxins }: { toxins: Toxin[] }) {
  if (!toxins.length) return null;
  return (
    <>
      {toxins.map((t) => (
        <details key={t.id} className="toxin-details">
          <summary>La sostanza: {t.name}</summary>
          <ToxinBody t={t} />
        </details>
      ))}
    </>
  );
}
