// US-29 (#202) : le fil de ce qui a changé, tiré de l'historique des alertes (US-09). Chaque début ou fin
// de période enregistrée est un changement, à l'heure enregistrée ; rien n'est déduit ni inventé.
import type { PeriodeAlerte } from "../db/historiqueAlertes";

export interface Changement {
  /** Clé stable, pour les listes. */
  id: string;
  ile: string;
  source: PeriodeAlerte["source"];
  /** Début ou fin de la période. */
  sorte: "debut" | "fin";
  /** Niveau de vigilance Météo-France ou code NHC de la période. */
  niveau: string;
  systemeId: string | null;
  /** ISO 8601 : heure du bulletin Météo-France, de l'avis NHC, ou de la lecture qui a vu la fin d'une alerte NHC. */
  heure: string;
}

const instant = (iso: string) => Date.parse(iso);

function changement(periode: PeriodeAlerte, sorte: Changement["sorte"], heure: string): Changement {
  const { ile, source, niveau, systemeId } = periode;
  return { id: `${ile} ${source} ${niveau} ${sorte} ${heure}`, ile, source, sorte, niveau, systemeId, heure };
}

/**
 * Changements de toutes les périodes données, du plus récent au plus ancien. La fin d'une période
 * n'est pas répétée quand une autre période de la même île et de la même source commence au même
 * instant : un passage du jaune à l'orange tient en une ligne.
 */
export function changementsDepuisPeriodes(periodes: PeriodeAlerte[]): Changement[] {
  const remplacee = (periode: PeriodeAlerte, fin: string) =>
    periodes.some((p) => p !== periode && p.ile === periode.ile && p.source === periode.source && instant(p.debut) === instant(fin));
  const changements = periodes.flatMap((periode) => [
    changement(periode, "debut", periode.debut),
    ...(periode.fin !== null && !remplacee(periode, periode.fin) ? [changement(periode, "fin", periode.fin)] : []),
  ]);
  // Tri stable : à heure égale, l'ordre des périodes reçues est gardé.
  return changements.sort((a, b) => instant(b.heure) - instant(a.heure));
}

/** Filtres de l'onglet Alertes : tout le fil, une île suivie, ou un système. */
export type FiltreFil = { sorte: "tout" } | { sorte: "ile"; ile: string } | { sorte: "systeme"; systemeId: string };

/** Les changements qui passent le filtre, dans l'ordre reçu. */
export function filtrerChangements(changements: Changement[], filtre: FiltreFil): Changement[] {
  switch (filtre.sorte) {
    case "tout":
      return changements;
    case "ile":
      return changements.filter((changement) => changement.ile === filtre.ile);
    case "systeme":
      return changements.filter((changement) => changement.systemeId === filtre.systemeId);
  }
}

/** Identifiants des systèmes rattachés aux changements, sans doublon, dans l'ordre reçu. */
export function systemesDuFil(changements: Changement[]): string[] {
  return [...new Set(changements.flatMap(({ systemeId }) => (systemeId === null ? [] : [systemeId])))];
}

/**
 * Le filtre demandé dans l'adresse (`?ile=…` ou `?systeme=…`), s'il désigne une île affichée ou un
 * système du fil ; sinon tout le fil, plutôt qu'une liste vide qui laisserait croire au calme.
 */
export function filtreDepuisRecherche(
  recherche: { ile?: string | string[]; systeme?: string | string[] },
  iles: string[],
  systemes: string[],
): FiltreFil {
  const { ile, systeme } = recherche;
  if (typeof ile === "string" && iles.includes(ile)) return { sorte: "ile", ile };
  if (typeof systeme === "string" && systemes.includes(systeme)) return { sorte: "systeme", systemeId: systeme };
  return { sorte: "tout" };
}
