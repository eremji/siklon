// US-25 (#198) : la phrase qui dit en mots quand le système passera au plus près de l'île.
// Partagée par le passage de l'accueil et de la page de l'île, et par les lignes compactes de l'US-27.
import { type Ile, nomVille } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import type { PositionsPrevues } from "@/lib/nhc/positions";
import { PASSAGE } from "@/lib/textes/passage";
import { chronologiePassage } from "./chronologie";
import { directionEnMots, distanceEnMots, momentEnMots } from "./enMots";

/** « Kyle passera au plus près cette nuit, autour de 200 km au sud-est de Pointe-à-Pitre. », ou null sans trajectoire. */
export function phrasePassage(ile: Ile, nomSysteme: string, prevision: PositionsPrevues, maintenant: Date, langue: Langue): string | null {
  const chronologie = chronologiePassage(prevision.positions, ile.pointReference);
  if (!chronologie) return null;
  const { plusPres } = chronologie;
  const textes = PASSAGE[langue];
  const ville = nomVille(ile, langue);
  return maintenant.getTime() < Date.parse(plusPres.heure)
    ? textes.passera(
        nomSysteme,
        momentEnMots(plusPres.heure, maintenant, ile.fuseau, langue),
        distanceEnMots(plusPres.distanceKm, langue),
        directionEnMots(plusPres.direction, langue),
        ville,
      )
    : textes.seloigne(nomSysteme, ville);
}
