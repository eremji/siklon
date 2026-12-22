// Copie des jetons de DESIGN.md pour ce qui ne lit pas les variables CSS : le manifeste
// d'application, les icônes, l'image d'aperçu du partage (US-21) dessinées par next/og, et les e-mails.
// jetons.test.ts vérifie qu'ils suivent globals.css.

/** Thème clair : noms et valeurs des jetons de globals.css. */
export const JETONS_CLAIR = {
  bg: "#F6F3EC",
  soft: "#DCD5C8",
  text: "#12181B",
  "text-2": "#4F5559",
  header: "#0E5E6F",
  "header-text": "#FFFFFF",
  accent: "#0E5E6F",
  "on-accent": "#FFFFFF",
  "vig-jaune": "#FACC15",
  "vig-orange": "#EA7A00",
  "vig-rouge": "#B91C1C",
  "vig-violet": "#6B21A8",
  "vig-gris": "#4B5563",
  "nhc-hwr": "#9D174D",
  "nhc-twr": "#1D4ED8",
  "nhc-hwa": "#F9A8D4",
  "nhc-twa": "#93C5FD",
  "on-vig-clair": "#10292E",
  "on-vig-fonce": "#FFFFFF",
  "danger-soft": "#FDECEC",
} as const;

/** Thème Veilleuse (sombre, noir pur). */
export const JETONS_SOMBRE = {
  bg: "#000000",
  soft: "#262C2F",
  text: "#EEF0EC",
  "text-2": "#A3AAAD",
  header: "#121618",
  "header-text": "#EEF0EC",
  /** Turquoise de la spirale sur l'icône (DESIGN.md, « Logo et icône »). */
  accent: "#5EC4C9",
  "on-accent": "#00282C",
  // Les autres couleurs d'alerte sont celles du thème clair.
  "vig-rouge": "#DC2626",
  "vig-violet": "#9333EA",
  "vig-gris": "#64748B",
  "nhc-hwr": "#DB2777",
  "nhc-twr": "#2563EB",
} as const;
