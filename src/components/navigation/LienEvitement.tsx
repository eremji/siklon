import type { Langue } from "@/lib/langues";
import { COMMUN } from "@/lib/textes/commun";

/** Cible du lien d'évitement : l'enveloppe du contenu des pages, dans le layout racine. */
export const ID_CONTENU = "contenu";

/**
 * Lien d'évitement (US-15) : premier arrêt du clavier sur chaque page. Il reste au-dessus de
 * l'écran et ne descend que quand il a le focus.
 */
export function LienEvitement({ langue }: { langue: Langue }) {
  return (
    <a
      href={`#${ID_CONTENU}`}
      className="fixed top-2 left-4 z-30 flex min-h-11 -translate-y-[200%] items-center rounded-full bg-accent px-5 text-base font-bold text-on-accent focus:translate-y-0"
    >
      {COMMUN[langue].evitement}
    </a>
  );
}
