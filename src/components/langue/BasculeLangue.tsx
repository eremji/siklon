// Bascule FR/EN de l'en-tête (US-10, US-32) : ouvre la même page dans l'autre langue et garde le choix
// (route /api/langue). Libellé écrit dans la langue d'arrivée, prononcé dans cette langue (lang) ;
// le drapeau l'accompagne, jamais seul.
import { Drapeau } from "./Drapeau";
import type { Langue } from "@/lib/langues";

const AUTRE: Record<Langue, { langue: Langue; nom: string }> = {
  fr: { langue: "en", nom: "English" },
  en: { langue: "fr", nom: "Français" },
};

/** `page` : chemin de la page sans la langue (« /iles/guadeloupe ») ; inconnu, /api/langue lit le Referer. */
export function BasculeLangue({ langue, page }: { langue: Langue; page?: string }) {
  const autre = AUTRE[langue];
  const parametres = new URLSearchParams(page === undefined ? { vers: autre.langue } : { vers: autre.langue, page });
  return (
    // <a> et non <Link> : changer de langue recharge toute la page (autre mise en page racine),
    // et une route d'API ne se précharge pas.
    <a
      href={`/api/langue?${parametres}`}
      lang={autre.langue}
      hrefLang={autre.langue}
      className="inline-flex min-h-11 min-w-11 items-center gap-2 px-1 text-sm text-accent underline underline-offset-4"
    >
      <Drapeau langue={autre.langue} />
      {autre.nom}
    </a>
  );
}
