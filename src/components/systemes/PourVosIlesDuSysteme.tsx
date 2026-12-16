import { cookies } from "next/headers";
import { PartageSysteme } from "@/components/partage/PartageSysteme";
import { COOKIE_ILE, ileDuCookie } from "@/lib/accueil/ileChoisie";
import { ilesSuiviesCourantes } from "@/lib/accueil/ilesSuiviesCourantes";
import { alerteDeLIle, fixturesDeLaRequete } from "@/lib/accueil/lectures";
import type { Langue } from "@/lib/langues";
import { positionsNhc } from "@/lib/nhc/lecture";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { PourVosIles } from "./PourVosIles";

/**
 * US-27 (#200), livraison 2 : lectures de « Pour vos îles » sur la fiche d'un système, comme l'accueil :
 * les îles suivies du compte, sinon l'île choisie sur le téléphone (cookie) ; leurs alertes et les
 * positions prévues de ce système par les caches partagés. Le bouton de partage reçoit les mêmes îles.
 * Chargé à part (Suspense) : la fiche n'attend jamais la base.
 */
export async function PourVosIlesDuSysteme({ langue, systeme, nhcAncien }: {
  langue: Langue;
  systeme: SystemeActif;
  nhcAncien: string | null;
}) {
  const [suivies, magasin, fixtures] = await Promise.all([ilesSuiviesCourantes(), cookies(), fixturesDeLaRequete()]);
  const choisie = ileDuCookie(magasin.get(COOKIE_ILE)?.value);
  const liste = suivies.length > 0 ? suivies : choisie ? [choisie] : [];
  const [alertes, positions] = await Promise.all([
    Promise.all(liste.map((ile) => alerteDeLIle(ile, fixtures))),
    positionsNhc(fixtures.nhc, [systeme]),
  ]);
  const iles = liste.map((ile, rang) => ({ ile, alerte: alertes[rang]! }));
  const propres = systeme.id in positions ? { [systeme.id]: positions[systeme.id]! } : {};
  return (
    <>
      <PourVosIles iles={iles} systeme={systeme} positions={propres} maintenant={new Date()} langue={langue} />
      <PartageSysteme systeme={systeme} nhcAncien={nhcAncien} suivies={iles.length > 0 ? { iles, positions: propres } : null} />
    </>
  );
}
