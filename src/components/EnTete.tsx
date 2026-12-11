"use client";
// En-tête commun à toutes les pages (US-32, #223, DESIGN.md « En-tête ») : en haut à droite, le lien
// Confidentialité puis le choix de langue. Remplace l'ancien pied de page. Rendu dans FournisseurLangue (Lien).
import { usePathname } from "next/navigation";
import { BasculeLangue } from "@/components/langue/BasculeLangue";
import { Lien } from "@/components/langue/Lien";
import { decouperChemin, type Langue } from "@/lib/langues";
import { COMMUN } from "@/lib/textes/commun";

function Barre({ langue, page }: { langue: Langue; page?: string }) {
  const actif = page === "/confidentialite";
  return (
    <header className="mx-auto flex w-full max-w-md items-center justify-end gap-2 px-4 pt-1">
      <Lien
        href="/confidentialite"
        aria-current={actif ? "page" : undefined}
        className={`inline-flex min-h-11 items-center gap-1.5 px-1 text-sm ${
          actif ? "font-bold text-foreground" : "text-accent underline underline-offset-4"
        }`}
      >
        {/* Bouclier en trait (DESIGN.md, « Accessibilité ») : décoratif, le mot le nomme. */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-5 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6l-7-3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
        {COMMUN[langue].entete.confidentialite}
      </Lien>
      {/* Sans page connue (secours), la route reprend la page d'origine dans le Referer. */}
      <BasculeLangue langue={langue} page={page} />
    </header>
  );
}

/** Pendant le prérendu des pages dont l'adresse n'est connue qu'à la requête : sans page en cours. */
export function EnTeteSansPage({ langue }: { langue: Langue }) {
  return <Barre langue={langue} />;
}

export function EnTete({ langue }: { langue: Langue }) {
  return <Barre langue={langue} page={decouperChemin(usePathname()).reste} />;
}
