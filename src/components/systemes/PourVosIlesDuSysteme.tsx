import { cookies } from "next/headers";
import { cache } from "react";
import { PartageSysteme } from "@/components/partage/PartageSysteme";
import { COOKIE_ILE, ileDuCookie } from "@/lib/accueil/ileChoisie";
import { ilesSuiviesCourantes } from "@/lib/accueil/ilesSuiviesCourantes";
import { alerteDeLIle, fixturesDeLaRequete } from "@/lib/accueil/lectures";
import type { Langue } from "@/lib/langues";
import { positionsNhc } from "@/lib/nhc/lecture";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { PourVosIles } from "./PourVosIles";

/**
 * US-27 (#200) : lectures de « Pour vos îles » sur la fiche d'un système, comme l'accueil : les îles
 * suivies du compte, sinon l'île choisie sur le téléphone (cookie) ; leurs alertes et les positions
 * prévues de ce système par les caches partagés. Une seule lecture par requête (cache) : le bloc et le
 * bouton de partage, placés loin l'un de l'autre sur la fiche G (#206), reçoivent les mêmes îles.
 */
const ilesDuSysteme = cache(async (id: string, emplacement: string) => {
  const [suivies, magasin, fixtures] = await Promise.all([ilesSuiviesCourantes(), cookies(), fixturesDeLaRequete()]);
  const choisie = ileDuCookie(magasin.get(COOKIE_ILE)?.value);
  const liste = suivies.length > 0 ? suivies : choisie ? [choisie] : [];
  const [alertes, positions] = await Promise.all([
    Promise.all(liste.map((ile) => alerteDeLIle(ile, fixtures))),
    positionsNhc(fixtures.nhc, [{ id, emplacement }]),
  ]);
  const iles = liste.map((ile, rang) => ({ ile, alerte: alertes[rang]! }));
  const propres = id in positions ? { [id]: positions[id]! } : {};
  return { iles, positions: propres };
});

/** « Pour vos îles » (US-27), chargé à part (Suspense) : la fiche n'attend jamais la base. */
export async function PourVosIlesDuSysteme({ langue, systeme }: { langue: Langue; systeme: SystemeActif }) {
  const { iles, positions } = await ilesDuSysteme(systeme.id, systeme.emplacement);
  return <PourVosIles iles={iles} systeme={systeme} positions={positions} maintenant={new Date()} langue={langue} />;
}

/** Bouton de partage du système, avec une phrase par île suivie (US-27), rond sur la fiche G (#206). */
export async function PartageDuSysteme({ systeme, nhcAncien }: { systeme: SystemeActif; nhcAncien: string | null }) {
  const { iles, positions } = await ilesDuSysteme(systeme.id, systeme.emplacement);
  return (
    <PartageSysteme
      systeme={systeme}
      nhcAncien={nhcAncien}
      suivies={iles.length > 0 ? { iles, positions } : null}
      forme="rond"
    />
  );
}
