// Thème Auto / Clair / Veilleuse (#196, termine l'US-16 #16) : DESIGN.md, « Thèmes ».
// Le choix est conservé sur le téléphone et posé sur <html data-theme> avant le premier affichage
// (SCRIPT_THEME), puis changé par le bouton de la page Compte (choisirTheme).
import { JETONS_CLAIR, JETONS_SOMBRE } from "@/lib/pwa/jetons";

/** Auto suit le téléphone ; light (Clair) et dark (Veilleuse) le forcent. */
export type ChoixTheme = "auto" | "light" | "dark";

export const CHOIX_THEME: readonly ChoixTheme[] = ["auto", "light", "dark"];

export const CLE_THEME = "siklon-theme";

/** Événement envoyé à la page après un changement de thème (la carte se repeint). */
export const EVENEMENT_THEME = "siklon:theme";

const COULEURS_BARRE = { light: JETONS_CLAIR.bg, dark: JETONS_SOMBRE.bg };

/**
 * Pose le thème sur la page : attribut data-theme de <html> et couleur de la barre d'état
 * (theme-color). Sans référence extérieure : SCRIPT_THEME en recopie le texte.
 */
function poserTheme(choix: string | null, barre: { light: string; dark: string }) {
  const racine = document.documentElement;
  const force = choix === "light" || choix === "dark" ? choix : null;
  if (force) racine.setAttribute("data-theme", force);
  else racine.removeAttribute("data-theme");
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    const sombre = (meta.getAttribute("media") || "").indexOf("dark") >= 0;
    meta.setAttribute("content", force ? barre[force] : sombre ? barre.dark : barre.light);
  });
}

export function appliquerTheme(choix: ChoixTheme) {
  poserTheme(choix, COULEURS_BARRE);
}

export function lireChoixTheme(): ChoixTheme {
  try {
    const valeur = localStorage.getItem(CLE_THEME);
    return valeur === "light" || valeur === "dark" ? valeur : "auto";
  } catch {
    return "auto";
  }
}

/** Conserve le choix, l'applique et prévient la page. */
export function choisirTheme(choix: ChoixTheme) {
  try {
    if (choix === "auto") localStorage.removeItem(CLE_THEME);
    else localStorage.setItem(CLE_THEME, choix);
  } catch {
    // Stockage refusé (navigation privée) : le choix vaut pour cette page seulement.
  }
  appliquerTheme(choix);
  window.dispatchEvent(new Event(EVENEMENT_THEME));
}

/** Script en ligne exécuté avant le premier affichage : pas d'éclair de l'autre thème. */
export const SCRIPT_THEME = `try{(${poserTheme.toString()})(localStorage.getItem(${JSON.stringify(CLE_THEME)}),${JSON.stringify(
  COULEURS_BARRE,
)})}catch(e){}`;
