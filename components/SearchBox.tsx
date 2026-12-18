"use client";

/** Casella di ricerca dentro le schede: filtra mentre si scrive. */
export default function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="sheet-search">
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" aria-hidden>
        <circle cx="7" cy="7" r="4.6" />
        <path d="m10.4 10.4 3.6 3.6" />
      </svg>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {value && (
        <button type="button" className="sheet-search-clear" onClick={() => onChange("")} aria-label="Cancella la ricerca">
          ×
        </button>
      )}
    </label>
  );
}

const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

/** Vero se ogni parola cercata compare in almeno uno dei testi, senza badare ad accenti e maiuscole. */
export function matches(query: string, ...texts: string[]) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = fold(texts.join(" "));
  return words.every((w) => hay.includes(w));
}
