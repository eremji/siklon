// US-29 (#202), livraison 3 : ce que la vérification enregistre pour une île, d'après le flux NHC et les
// positions prévues lus en direct, jamais d'après des données de secours. Un système compte pour une île
// tant que sa trajectoire prévue passe dans RADIUS_WATCH_KM (estimation Siklon) : son entrée, ses
// changements de catégorie annoncés par le NHC, puis sa sortie.
import type { EvenementSysteme } from "../db/evenementsSystemes";
import type { Ile } from "../iles";
import { evaluerMenaces } from "../nhc/menace";
import type { PositionsPrevues } from "../nhc/positions";
import { type SystemeActif, categorieSaffirSimpson } from "../nhc/systemes";

/** Classification NHC (TD, TS…) ; HU1 à HU5 pour un ouragan dont la catégorie est connue. */
export function stadeSysteme({ classification, ventKt }: Pick<SystemeActif, "classification" | "ventKt">): string {
  const categorie = classification === "HU" ? categorieSaffirSimpson(ventKt) : null;
  return categorie === null ? classification : `HU${categorie}`;
}

/**
 * Événements à enregistrer pour l'île. `derniers` : le dernier événement enregistré de chaque système
 * pour cette île ; `systemes` : le flux NHC lu en direct. Sans positions lues en direct pour un système,
 * rien n'est déduit pour lui ; un système disparu du flux n'est pas déclaré sorti du rayon.
 */
export function evenementsAEcrire(
  ile: Ile,
  derniers: EvenementSysteme[],
  systemes: SystemeActif[],
  positions: Record<string, PositionsPrevues>,
): EvenementSysteme[] {
  const enDirect = Object.fromEntries(Object.entries(positions).filter(([, lues]) => !lues.echecLe));
  const { menaces } = evaluerMenaces(ile, systemes, enDirect);
  const dernierDe = (id: string) => derniers.find(({ systemeId }) => systemeId === id);
  const ecrire = (systeme: SystemeActif, sorte: EvenementSysteme["sorte"], avis: { numero: string; emisLe: string }) => ({
    ile: ile.slug,
    systemeId: systeme.id,
    nom: systeme.nom,
    sorte,
    stade: stadeSysteme(systeme),
    avisNumero: avis.numero,
    heure: avis.emisLe,
  });

  const entrees = menaces.flatMap(({ systeme, avis }) => {
    const dernier = dernierDe(systeme.id);
    if (!dernier || dernier.sorte === "sortie-rayon") return [ecrire(systeme, "entree-rayon", avis)];
    return dernier.stade === stadeSysteme(systeme) ? [] : [ecrire(systeme, "categorie", systeme.avis)];
  });
  const sorties = systemes.flatMap((systeme) => {
    const dernier = dernierDe(systeme.id);
    const prevision = enDirect[systeme.id];
    const menace = menaces.some((m) => m.systeme.id === systeme.id);
    if (!dernier || dernier.sorte === "sortie-rayon" || !prevision || menace) return [];
    return [ecrire(systeme, "sortie-rayon", prevision.avis)];
  });
  return [...entrees, ...sorties];
}
