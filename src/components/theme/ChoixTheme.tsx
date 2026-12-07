"use client";
// Bouton Auto / Clair / Veilleuse de la page Compte (#196, termine l'US-16 #16) : DESIGN.md, « Thèmes ».
import { useSyncExternalStore } from "react";
import type { Langue } from "@/lib/langues";
import { COMMUN } from "@/lib/textes/commun";
import { CHOIX_THEME, choisirTheme, EVENEMENT_THEME, lireChoixTheme, type ChoixTheme as Choix } from "@/lib/theme/theme";

function abonner(prevenir: () => void) {
  window.addEventListener(EVENEMENT_THEME, prevenir);
  // Choix changé dans un autre onglet.
  window.addEventListener("storage", prevenir);
  return () => {
    window.removeEventListener(EVENEMENT_THEME, prevenir);
    window.removeEventListener("storage", prevenir);
  };
}

// Au prérendu, le choix conservé sur le téléphone est inconnu : Auto, corrigé à l'hydratation.
const choixServeur = (): Choix => "auto";

export function ChoixTheme({ langue }: { langue: Langue }) {
  const textes = COMMUN[langue].theme;
  const choix = useSyncExternalStore(abonner, lireChoixTheme, choixServeur);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="flex flex-col">
        <span id="titre-theme" className="text-base font-bold">
          {textes.titre}
        </span>
        <span className="text-sm text-muted">{textes.explication}</span>
      </p>
      <div role="group" aria-labelledby="titre-theme" className="flex rounded-full bg-surface p-[3px] ring-1 ring-soft">
        {CHOIX_THEME.map((valeur) => (
          <button
            key={valeur}
            type="button"
            aria-pressed={choix === valeur}
            onClick={() => choisirTheme(valeur)}
            className={`min-h-11 min-w-12 rounded-full px-3 text-sm font-bold ${
              choix === valeur ? "bg-foreground text-background" : "text-muted"
            }`}
          >
            {textes.choix[valeur]}
          </button>
        ))}
      </div>
    </div>
  );
}
