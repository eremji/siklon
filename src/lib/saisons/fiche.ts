// Fiche historique d'un système pas encore publié dans HURDAT2 (US-18) : sa trajectoire vient des
// b-decks provisoires de sa saison, pour que chaque ligne du bilan ouvre une fiche.
import type { TempeteHistorique } from "../db/historique";
import type { SaisonProvisoire } from "./bdecks";

export interface TempeteProvisoire {
  tempete: TempeteHistorique;
  /** Dernière modification des b-decks par le NHC (ISO), ou null. */
  misAJourLe: string | null;
}

/** Système `AL<nn><aaaa>` lu dans les b-decks, ou null si sa saison est dans HURDAT2 ou s'il n'y figure pas. */
export async function tempeteProvisoire(
  id: string,
  derniereAnneeHurdat2: number | null,
  lireProvisoire: (annee: number) => Promise<SaisonProvisoire>,
): Promise<TempeteProvisoire | null> {
  const annee = Number(id.slice(4));
  if (derniereAnneeHurdat2 !== null && annee <= derniereAnneeHurdat2) return null;
  const saison = await lireProvisoire(annee);
  const trouvee = saison.tempetes.find((t) => t.id === id);
  if (!trouvee) return null;
  return { tempete: { id: trouvee.id, nom: trouvee.nom, annee: trouvee.annee, points: trouvee.points }, misAJourLe: saison.misAJourLe };
}
