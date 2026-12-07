// Les deux bilans de la page « Saisons » (US-18) : une saison déjà dans HURDAT2 s'y lit, une plus récente
// se lit dans les b-decks provisoires du NHC (décision du 2026-12-07). Chaque bilan se charge
// indépendamment : une source qui ne répond pas n'empêche pas l'autre bilan.
import type { TempeteHurdat2 } from "../hurdat2/parseur";
import type { SaisonProvisoire } from "./bdecks";
import { type Bilan, calculerBilan } from "./bilan";
import { type SaisonAffichee, saisonsAAfficher } from "./periode";

export type SourceSaison = { type: "hurdat2" } | { type: "provisoire"; misAJourLe: string | null; luLe: string };

export type BilanAffiche =
  | { saison: SaisonAffichee; etat: "ok"; bilan: Bilan; source: SourceSaison }
  | { saison: SaisonAffichee; etat: "indisponible" };

export interface SourcesSaisons {
  /** Dernière saison importée de HURDAT2, ou null si l'import est inconnu (base vide ou indisponible). */
  derniereAnneeHurdat2: number | null;
  lireHurdat2: (annee: number) => Promise<Pick<TempeteHurdat2, "id" | "nom" | "points">[]>;
  lireProvisoire: (annee: number) => Promise<SaisonProvisoire>;
}

export async function bilansDesSaisons(maintenant: Date, sources: SourcesSaisons): Promise<BilanAffiche[]> {
  const provisoires = new Map<number, Promise<SaisonProvisoire>>();
  const provisoire = (annee: number) => {
    if (!provisoires.has(annee)) provisoires.set(annee, sources.lireProvisoire(annee));
    return provisoires.get(annee)!;
  };
  const dansHurdat2 = (annee: number) => sources.derniereAnneeHurdat2 !== null && annee <= sources.derniereAnneeHurdat2;

  let saisons = saisonsAAfficher(maintenant);
  const siTempeteAvantSaison = saisonsAAfficher(maintenant, true);
  // Avant le 1er juin, une tempête nommée déjà formée ouvre la nouvelle saison.
  const nouvelle = siTempeteAvantSaison[0].annee;
  if (nouvelle !== saisons[0].annee && !dansHurdat2(nouvelle)) {
    try {
      if (calculerBilan(nouvelle, (await provisoire(nouvelle)).tempetes).tempetesNommees > 0) saisons = siTempeteAvantSaison;
    } catch {
      // Sans réponse du NHC, la saison précédente reste la première.
    }
  }

  return Promise.all(
    saisons.map(async (saison): Promise<BilanAffiche> => {
      try {
        if (dansHurdat2(saison.annee)) {
          const tempetes = await sources.lireHurdat2(saison.annee);
          return { saison, etat: "ok", bilan: calculerBilan(saison.annee, tempetes), source: { type: "hurdat2" } };
        }
        const { tempetes, misAJourLe, luLe } = await provisoire(saison.annee);
        return { saison, etat: "ok", bilan: calculerBilan(saison.annee, tempetes), source: { type: "provisoire", misAJourLe, luLe } };
      } catch (erreur) {
        console.error(`Bilan de la saison ${saison.annee} indisponible :`, erreur instanceof Error ? erreur.message : "erreur inconnue");
        return { saison, etat: "indisponible" };
      }
    }),
  );
}
