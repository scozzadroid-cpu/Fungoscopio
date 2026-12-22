import { useLayoutEffect, type RefObject } from "react";

/**
 * Un menu dentro il pannello: se tutto il contenuto ci sta, il menu può uscire dal bordo; se il pannello scorre, resta
 * dentro e si porta in vista. Lasciarlo uscire anche in quel caso farebbe perdere il punto e sbordare le sezioni.
 */
export function useMenuRoom(root: RefObject<HTMLElement | null>, open: boolean) {
  useLayoutEffect(() => {
    const body = root.current?.closest<HTMLElement>(".sidebar-body");
    const list = root.current?.querySelector<HTMLElement>(".select-list");
    if (!open || !body || !list) return;
    list.style.display = "none";
    const fits = body.scrollHeight <= body.clientHeight + 1;
    list.style.display = "";
    if (fits) body.classList.add("lets-menu-out");
    else list.scrollIntoView({ block: "nearest" });
    return () => body.classList.remove("lets-menu-out");
  }, [root, open]);
}
