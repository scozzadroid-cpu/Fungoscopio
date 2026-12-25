"use client";

import { useEffect } from "react";

/** Un errore imprevisto non deve lasciare la pagina vuota: un messaggio e il tasto per ripartire. */
export default function ErrorPage({ error }: { error: unknown }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="fatal">
      <h1>Qualcosa è andato storto</h1>
      <p>La mappa si è fermata per un errore imprevisto. Di solito basta ricaricare la pagina.</p>
      <button className="tour-btn is-primary" onClick={() => window.location.reload()}>
        Ricarica
      </button>
    </main>
  );
}
