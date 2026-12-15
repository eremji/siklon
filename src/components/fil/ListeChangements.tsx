import { Lien } from "@/components/langue/Lien";
import type { Changement } from "@/lib/fil/changements";
import { nomIle, trouverIle } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { TYPES_ALERTE } from "@/lib/nhc/alertes";
import { formaterHeureAntilles } from "@/lib/nhc/fraicheur";
import { estIdSysteme } from "@/lib/nhc/identifiant";
import { CLASSIFICATIONS, type Classification, libelleType } from "@/lib/nhc/systemes";
import { estCode } from "@/lib/nhc/watches";
import { FIL } from "@/lib/textes/fil";
import { estNiveau, infoNiveau } from "@/lib/vigilance/niveaux";

/** Le stade enregistré (TS, HU2…) en mots, ou null s'il est inconnu. */
function stadeEnMots(stade: string, langue: Langue): string | null {
  const ouragan = /^HU([1-5])$/.exec(stade);
  if (ouragan) return FIL[langue].ouragan(ouragan[1]!);
  return (CLASSIFICATIONS as readonly string[]).includes(stade) ? libelleType(stade as Classification, langue) : null;
}

/** La phrase d'un événement de système (livraison 3), ou null sans nom, avis ou stade connu. */
function phraseSysteme(ile: string, { sorte, niveau, nom: systeme, avis }: Changement, langue: Langue): string | null {
  const textes = FIL[langue];
  if (!systeme || !avis) return null;
  if (sorte === "entree-rayon") return textes.entreeRayon(ile, systeme, avis);
  if (sorte === "sortie-rayon") return textes.sortieRayon(ile, systeme, avis);
  const stade = stadeEnMots(niveau, langue);
  return stade && textes.categorie(ile, systeme, stade, avis);
}

/** La phrase d'un changement, ou null pour une île ou un niveau inconnus : jamais de ligne devinée. */
function phrase(changement: Changement, langue: Langue): string | null {
  const { ile: slug, source, sorte, niveau } = changement;
  const textes = FIL[langue];
  const ile = trouverIle(slug);
  if (!ile) return null;
  const nom = nomIle(ile, langue);
  if (sorte !== "debut" && sorte !== "fin") return phraseSysteme(nom, changement, langue);
  if (source === "meteo-france" && estNiveau(niveau)) {
    const { libelle } = infoNiveau(niveau, langue);
    return sorte === "debut" ? textes.vigilance(nom, libelle) : textes.finVigilance(nom, libelle);
  }
  if (source === "nhc" && estCode(niveau)) {
    const { libelle, origine, nature } = TYPES_ALERTE[niveau];
    return sorte === "debut" ? textes.alerteNhc(nom, libelle, origine) : textes.finAlerteNhc(nom, libelle, origine, nature);
  }
  return null;
}

/** Une ligne NHC ou une estimation Siklon ouvre la fiche de son système ; les autres, la page de l'île. */
function destination({ ile, source, systemeId }: Changement): string {
  return source !== "meteo-france" && systemeId !== null && estIdSysteme(systemeId) ? `/systemes/${systemeId}` : `/iles/${ile}`;
}

/**
 * US-29 (#202) : les lignes du fil de ce qui a changé, dans l'ordre reçu (du plus récent au plus
 * ancien), jusqu'à `limite`. Chaque ligne porte sa source et son heure, et mène à la page de l'île ou à la fiche du système.
 * Sans titre ni encadré : l'accueil (et le bloc de chaque île, US-24) l'insère sous son propre titre.
 */
export function ListeChangements({ changements, limite, nom, langue }: {
  changements: Changement[];
  limite?: number;
  /** Nom de la liste pour les lecteurs d'écran, quand aucun titre ne la précède. */
  nom?: string;
  langue: Langue;
}) {
  const textes = FIL[langue];
  const lignes = changements
    .map((changement) => ({ changement, texte: phrase(changement, langue) }))
    .filter((ligne): ligne is { changement: Changement; texte: string } => ligne.texte !== null)
    .slice(0, limite);
  return (
    <ul aria-label={nom} className="flex flex-col">
      {lignes.map(({ changement, texte }) => (
        <li key={changement.id} className="border-b border-soft last:border-b-0">
          <Lien href={destination(changement)} className="flex min-h-11 flex-col justify-center gap-0.5 py-3">
            <span className="text-base font-bold">{texte}</span>
            <span className="text-sm text-muted tabular-nums">
              {textes.ligneSource(textes.sources[changement.source], formaterHeureAntilles(changement.heure, langue))}
            </span>
          </Lien>
        </li>
      ))}
    </ul>
  );
}
