// Message partagé avec le lien (US-21) : uniquement des données officielles, avec leur source et
// l'heure de l'avis (CLAUDE.md). Calculé au moment du partage, pour signaler un avis devenu ancien.
import { consigneIle } from "@/lib/accueil/consigneIle";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { ordreDesIles } from "@/lib/gravite";
import { type Ile, nomIle, nomVille } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { formaterDistance, formaterHeurePassage } from "@/lib/menace/formatage";
import { evaluerMenaces } from "@/lib/nhc/menace";
import { ECHEANCE_MAX_H, type PositionsPrevues } from "@/lib/nhc/positions";
import { SEUIL_OBSOLESCENCE_H, estObsolete, formaterHeureAntilles, libelleHeureAntilles } from "@/lib/nhc/fraicheur";
import { type SystemeActif, categorieSaffirSimpson, libelleType } from "@/lib/nhc/systemes";
import { PARTAGE } from "@/lib/textes/partage";
import { SYSTEMES } from "@/lib/textes/systemes";
import { directionDeplacement, ktVersKmh, mphVersKmh } from "@/lib/unites";
import type { AlerteIle } from "./ile";

export interface ContenuPartage {
  titre: string;
  texte: string;
}

/** « Ouragan Kyle (cat. 4) », « Tempête tropicale Leah ». */
export function nomComplet(systeme: SystemeActif, langue: Langue): string {
  const categorie = systeme.classification === "HU" ? categorieSaffirSimpson(systeme.ventKt) : null;
  return PARTAGE[langue].nomSysteme(libelleType(systeme.classification, langue), systeme.nom, categorie);
}

export function deplacement({ deplacement }: SystemeActif, langue: Langue): string | null {
  const textes = PARTAGE[langue];
  if (!deplacement) return null;
  if (deplacement.vitesseMph === 0) return textes.stationnaire;
  return textes.deplacement(directionDeplacement(deplacement.directionDeg, langue), mphVersKmh(deplacement.vitesseMph));
}

/** Îles suivies et positions prévues du système, pour sa phrase par île (US-27). */
export interface IlesDuPartage {
  iles: { ile: Ile; alerte: AlerteIle }[];
  positions: Record<string, PositionsPrevues>;
}

/**
 * US-27 (#200) : une phrase par île, de la plus menacée à la moins menacée (échelle Siklon), avec
 * l'heure et la distance absolues du passage de ce système (estimation Siklon) ; puis la source datée
 * des niveaux d'alerte, une fois par bulletin.
 */
function phrasesIles(systeme: SystemeActif, langue: Langue, maintenant: Date, { iles, positions }: IlesDuPartage): string[] {
  const textes = PARTAGE[langue];
  const sources = new Set<string>();
  const phrases = ordreDesIles(iles, [systeme], positions).map(({ ile, alerte }) => {
    const nom = nomIle(ile, langue);
    const niveau = consigneIle(alerte, langue, nom);
    sources.add(niveau.source);
    const entete = textes.ileNiveau(nom, niveau.niveau, niveau.origine);
    const ville = nomVille(ile, langue);
    const { menaces, sansPrevision } = evaluerMenaces(ile, [systeme], positions);
    const [menace] = menaces;
    if (menace) {
      const { heure, distanceKm } = menace.passage;
      const atteinte = Date.parse(heure) <= maintenant.getTime();
      return textes.ilePlusPres(entete, formaterHeurePassage(heure, ile.fuseau, langue), formaterDistance(distanceKm, langue), ville, atteinte);
    }
    if (sansPrevision.length > 0) return textes.ileSansPrevision(entete, systeme.nom);
    return textes.ileHorsRayon(entete, systeme.nom, RADIUS_WATCH_KM, ville, ECHEANCE_MAX_H / 24);
  });
  return [...phrases, ...sources];
}

/**
 * Message partagé depuis la fiche d'un système actif (US-02). `nhcAncien` est l'heure de la dernière
 * lecture réussie quand la mise à jour du NHC a échoué (US-11, `derniereDonneeGardee`).
 */
export function partageSysteme(
  systeme: SystemeActif,
  langue: Langue,
  maintenant: Date,
  nhcAncien: string | null = null,
  suivies: IlesDuPartage | null = null,
): ContenuPartage {
  const textes = PARTAGE[langue];
  const { avis } = systeme;
  // Daté : un message relu plus tard ne doit pas passer pour actuel.
  const phrases = [
    textes.partage(formaterHeureAntilles(maintenant.toISOString(), langue), libelleHeureAntilles(langue)),
    textes.systeme(nomComplet(systeme, langue), ktVersKmh(systeme.ventKt), deplacement(systeme, langue)),
    textes.sourceNhc(avis.numero, formaterHeureAntilles(avis.emisLe, langue), libelleHeureAntilles(langue)),
  ];
  if (suivies) phrases.push(...phrasesIles(systeme, langue, maintenant, suivies));
  if (nhcAncien) phrases.push(textes.echecNhc(formaterHeureAntilles(nhcAncien, langue), libelleHeureAntilles(langue)));
  if (estObsolete(avis.emisLe, maintenant)) phrases.push(SYSTEMES[langue].obsolescence(SEUIL_OBSOLESCENCE_H));
  return {
    titre: textes.titre(`${libelleType(systeme.classification, langue)} ${systeme.nom}`),
    texte: phrases.join(" "),
  };
}
