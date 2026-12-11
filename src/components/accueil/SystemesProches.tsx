import { PassageEnMots } from "@/components/menace/PassageEnMots";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { type Ile, nomVille } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { evaluerMenaces, systemeLePlusProche } from "@/lib/nhc/menace";
import { ECHEANCE_MAX_H, type PositionsPrevues } from "@/lib/nhc/positions";
import { ACCUEIL } from "@/lib/textes/accueil";

const JOURS_PREVUS = ECHEANCE_MAX_H / 24;

/**
 * US-25 (#198) : sur l'accueil, le système qui passe le plus près de l'île en tête, dit en mots ;
 * les autres systèmes dans le rayon sont seulement nommés (décision du 2026-12-11). Sans système
 * dans le rayon, une phrase le dit.
 */
export function SystemesProches({ ile, systemes, rejetes, positions, maintenant, langue }: {
  ile: Ile;
  systemes: SystemeActif[];
  rejetes: number;
  positions: Record<string, PositionsPrevues>;
  maintenant: Date;
  langue: Langue;
}) {
  const textes = ACCUEIL[langue].systemes;
  const ville = nomVille(ile, langue);
  const { menaces, sansPrevision } = evaluerMenaces(ile, systemes, positions);
  const idProche = systemeLePlusProche(menaces);
  const proche = menaces.find(({ systeme }) => systeme.id === idProche);
  if (!proche) {
    const phrase = sansPrevision.length > 0 || rejetes > 0 ? textes.horsRayonIncomplet : textes.horsRayon;
    return <p className="text-base">{phrase(RADIUS_WATCH_KM, ville, JOURS_PREVUS)}</p>;
  }
  const autres = menaces.filter((menace) => menace !== proche).map(({ systeme }) => systeme.nom);
  return (
    <>
      <PassageEnMots ile={ile} systeme={proche.systeme} prevision={positions[proche.systeme.id]!} maintenant={maintenant} langue={langue} />
      {autres.length > 0 && (
        <p className="text-base">
          {textes.aussi(RADIUS_WATCH_KM, ville, new Intl.ListFormat(langue, { type: "conjunction" }).format(autres))}
        </p>
      )}
    </>
  );
}
