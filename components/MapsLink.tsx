/** Spillo di Google Maps con i colori del marchio, per riconoscere il collegamento a colpo d'occhio. */
export function MapsLogo({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="maps-logo">
      <path d="M12 1.5a7.5 7.5 0 0 0-6.4 11.4L12 22.5l6.4-9.6A7.5 7.5 0 0 0 12 1.5Z" fill="#ea4335" />
      <path d="M5.6 12.9 12 22.5V12.4l-4.8-4.8a7.5 7.5 0 0 0-1.6 5.3Z" fill="#fbbc04" opacity="0.95" />
      <path d="M12 12.4v10.1l3.2-4.8L12 12.4Z" fill="#34a853" />
      <path d="M12 1.5a7.5 7.5 0 0 0-4.8 6.1L12 12.4l5.2-5.2A7.5 7.5 0 0 0 12 1.5Z" fill="#4285f4" />
      <circle cx="12" cy="9" r="2.9" fill="#fff" />
    </svg>
  );
}

/** Collegamento a Google Maps: "full" è un pulsante con testo, "small" un pulsante secondario, "icon" solo il logo. */
export default function MapsLink({ href, variant, label = "Apri in Google Maps" }: { href: string; variant: "full" | "small" | "icon"; label?: string }) {
  return (
    <a
      className={`maps-link is-${variant}`}
      href={href}
      target="_blank"
      rel="noreferrer"
      title={label}
      aria-label={variant === "icon" ? label : undefined}
    >
      <MapsLogo size={variant === "full" ? 20 : variant === "small" ? 15 : 18} />
      {variant === "small" && <span>{label}</span>}
      {variant === "full" && (
        <>
          <span>{label}</span>
          <span className="maps-link-arrow" aria-hidden>
            ↗
          </span>
        </>
      )}
    </a>
  );
}
