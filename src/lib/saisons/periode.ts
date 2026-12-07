// Saisons montrées par la page « Saisons » (US-18, décision du 2026-12-07) : la plus récente saison
// commencée, puis la précédente. Une saison commence le 1er juin (DEBUT_SAISON), ou plus tôt si une
// tempête s'est formée avant, et reste « en cours » jusqu'au 30 novembre (FIN_SAISON) inclus.
// Hors saison, la première est donc la dernière saison terminée.
import { DEBUT_SAISON, FIN_SAISON } from "../constantes";

/** Fuseau des Antilles : UTC−4 toute l'année, sans heure d'été. */
const FUSEAU_ANTILLES = "America/Martinique";

const FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSEAU_ANTILLES,
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

export interface SaisonAffichee {
  annee: number;
  enCours: boolean;
}

/** Les deux saisons à montrer, la plus récente d'abord ; `tempeteAvantSaison` : une tempête s'est déjà formée cette année. */
export function saisonsAAfficher(maintenant: Date, tempeteAvantSaison = false): [SaisonAffichee, SaisonAffichee] {
  const parties = Object.fromEntries(FORMAT.formatToParts(maintenant).map(({ type, value }) => [type, Number(value)]));
  const jour = parties.month * 100 + parties.day;
  const commencee = tempeteAvantSaison || jour >= DEBUT_SAISON.mois * 100 + DEBUT_SAISON.jour;
  const annee = commencee ? parties.year : parties.year - 1;
  const enCours = commencee && jour <= FIN_SAISON.mois * 100 + FIN_SAISON.jour;
  return [
    { annee, enCours },
    { annee: annee - 1, enCours: false },
  ];
}
