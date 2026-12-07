import { cookies } from "next/headers";
import { connection } from "next/server";
import { ilesSuiviesCourantes } from "@/lib/accueil/ilesSuiviesCourantes";
import { CarteSystemes } from "@/components/carte/CarteSystemes";
import { terresCarteSimplifiee } from "@/lib/carte/terres";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { previsionEnCache } from "@/lib/nhc/cache";
import { fluxNhc } from "@/lib/nhc/lecture";
import { chargerPrevisions } from "@/lib/nhc/previsions";
import { COOKIE_FIXTURE, fixtureDemandee, previsionsFixture } from "@/lib/nhc/source";
import { ListeSystemes } from "./ListeSystemes";

// Lit le flux NHC et les prévisions à chaque requête, jamais pendant le build,
// à travers le cache partagé (une lecture par minute au plus pour toutes les visites).
export async function SystemesActifs() {
  await connection();
  const fixture = fixtureDemandee(process.env, (await cookies()).get(COOKIE_FIXTURE)?.value);
  const flux = await fluxNhc(fixture);
  const systemes = flux.etat === "ok" ? flux.systemes : [];
  const [previsions, ilesSuivies] = await Promise.all([
    fixture ? previsionsFixture(fixture) : chargerPrevisions(systemes, previsionEnCache),
    ilesSuiviesCourantes(),
  ]);
  const carte = flux.etat === "ok" && (
    <CarteSystemes
      systemes={systemes}
      previsions={previsions}
      // US-23 : les côtes de la carte de secours, découpées ici pour rester hors du navigateur.
      terres={terresCarteSimplifiee(systemes, Object.values(previsions))}
    />
  );
  const liste = <ListeSystemes langue={await langueDeLaPage()} flux={flux} previsions={previsions} />;
  // US-14 : l'essentiel avant la carte. Un compte qui suit une île a déjà son résumé en haut de
  // l'accueil ; pour un visiteur, l'essentiel est la liste des systèmes.
  return ilesSuivies.length > 0 ? (
    <>
      {carte}
      {liste}
    </>
  ) : (
    <>
      {liste}
      {carte}
    </>
  );
}
