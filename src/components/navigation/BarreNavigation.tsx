"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { chemin as cheminDans, decouperChemin, type Langue } from "@/lib/langues";
import { COMMUN } from "@/lib/textes/commun";

// Refonte G (#196, DESIGN.md « Navigation ») : barre d'onglets fixe en bas, 4 onglets (décision 7) :
// Accueil, Carte, Alertes (US-29, #202) et Compte. Depuis l'US-24 (#197), Accueil est `/` et la
// carte `/carte`.

// Icônes en trait (DESIGN.md, « Accessibilité »), tracées sur une grille de 24.
const ICONES: Record<"accueil" | "carte" | "alertes" | "compte", ReactNode> = {
  accueil: (
    <>
      <path d="M3 18c3-1 5-1 9 0s6 1 9 0" />
      <path d="M8 15c0-4 2-7 4-8 2 1 4 4 4 8" />
      <path d="M12 7V3" />
    </>
  ),
  carte: (
    <>
      <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" />
      <path d="M9 4v14M15 6v14" />
    </>
  ),
  alertes: (
    <>
      <path d="M4 5h16v11H9l-5 4V5Z" />
      <path d="M8 9h8M8 12h5" />
    </>
  ),
  compte: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
    </>
  ),
};

const ENTREES = [
  { href: "/", libelle: "accueil", section: (chemin: string) => chemin === "/" || /^\/(iles|historique)(\/|$)/.test(chemin) },
  { href: "/carte", libelle: "carte", section: (chemin: string) => /^\/(carte|systemes)(\/|$)/.test(chemin) },
  { href: "/alertes", libelle: "alertes", section: (chemin: string) => /^\/alertes(\/|$)/.test(chemin) },
  { href: "/compte", libelle: "compte", section: (chemin: string) => /^\/compte(\/|$)/.test(chemin) },
] as const;

function Barre({ langue, chemin }: { langue: Langue; chemin?: string }) {
  // Les sections se reconnaissent au chemin sans la langue : /en/iles → /iles.
  const page = chemin === undefined ? undefined : decouperChemin(chemin).reste;
  const textes = COMMUN[langue].navigation;
  return (
    <nav
      aria-label={textes.nom}
      className="fixed inset-x-0 bottom-0 z-10 border-t border-soft bg-background pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      {/* Onglets de largeur égale, quel que soit leur nombre. */}
      <div className="mx-auto grid max-w-md auto-cols-fr grid-flow-col">
        {ENTREES.map(({ href, libelle, section }) => {
          const actif = page !== undefined && section(page);
          return (
            <Link
              key={libelle}
              href={cheminDans(langue, href)}
              aria-current={actif ? "page" : undefined}
              className={`flex min-h-13 flex-col items-center justify-center gap-0.5 text-[13px] ${
                actif ? "font-bold text-foreground" : "text-muted"
              }`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className={`box-content size-6 rounded-[14px] px-3.5 py-[3px] ${actif ? "bg-accent text-on-accent" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {ICONES[libelle]}
              </svg>
              {textes[libelle]}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

// Sans onglet actif : rendu pendant le prérendu des pages dont l'adresse n'est connue qu'à la requête.
export function BarreNavigationSansSection({ langue }: { langue: Langue }) {
  return <Barre langue={langue} />;
}

export function BarreNavigation({ langue }: { langue: Langue }) {
  return <Barre langue={langue} chemin={usePathname()} />;
}
