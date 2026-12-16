import { CarteSystemes } from "@/components/carte/CarteSystemes";
import { fixturesDeLaRequete } from "@/lib/accueil/lectures";
import { terresCarteSimplifiee } from "@/lib/carte/terres";
import { previsionEnCache } from "@/lib/nhc/cache";
import { chargerPrevisions } from "@/lib/nhc/previsions";
import { previsionsFixture } from "@/lib/nhc/source";
import type { SystemeActif } from "@/lib/nhc/systemes";

/**
 * Carte de la fiche d'un système (#206) : ce système seul, sa trajectoire et son cône prévus, par le
 * cache partagé des prévisions ; les côtes de la carte de secours sont découpées ici (US-23).
 */
export async function CarteDuSysteme({ systeme }: { systeme: SystemeActif }) {
  const fixtures = await fixturesDeLaRequete();
  const toutes = fixtures.nhc ? previsionsFixture(fixtures.nhc) : await chargerPrevisions([systeme], previsionEnCache);
  const previsions = systeme.id in toutes ? { [systeme.id]: toutes[systeme.id]! } : {};
  return (
    <CarteSystemes
      systemes={[systeme]}
      previsions={previsions}
      terres={terresCarteSimplifiee([systeme], Object.values(previsions))}
      surFiche
    />
  );
}
