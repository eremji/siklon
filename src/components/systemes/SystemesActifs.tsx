import { cookies } from "next/headers";
import { connection } from "next/server";
import { COOKIE_ILE, ileDuCookie } from "@/lib/accueil/ileChoisie";
import { ilesSuiviesCourantes } from "@/lib/accueil/ilesSuiviesCourantes";
import { alerteDeLIle, fixturesDeLaRequete } from "@/lib/accueil/lectures";
import { CarteSystemes } from "@/components/carte/CarteSystemes";
import { FournisseurIleCarte } from "@/components/carte/ContexteIleCarte";
import { LegendeCercle } from "@/components/carte/LegendeCercle";
import { SelecteurIle } from "@/components/carte/SelecteurIle";
import { terresAutourDesIles, terresCarteSimplifiee } from "@/lib/carte/terres";
import { ileDeDepart } from "@/lib/gravite";
import { type Ile, trouverIle } from "@/lib/iles";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { previsionEnCache } from "@/lib/nhc/cache";
import { fluxNhc } from "@/lib/nhc/lecture";
import { chargerPrevisions } from "@/lib/nhc/previsions";
import { previsionsFixture } from "@/lib/nhc/source";
import { ListeSystemes } from "./ListeSystemes";

/**
 * Île sur laquelle la carte s'ouvre (US-28). Les alertes ne sont lues que s'il faut départager
 * plusieurs îles : celle demandée dans l'adresse l'emporte, une île seule n'a pas de rivale.
 */
async function departCarte(
  iles: Ile[],
  demandee: Ile | undefined,
  systemes: { latitude: number; longitude: number }[],
  fixtures: Awaited<ReturnType<typeof fixturesDeLaRequete>>,
) {
  const alertes = demandee || iles.length < 2 ? [] : await Promise.all(iles.map((ile) => alerteDeLIle(ile, fixtures)));
  return ileDeDepart({ iles, alertes, systemes, demandee: demandee?.slug });
}

// Lit le flux NHC et les prévisions à chaque requête, jamais pendant le build,
// à travers le cache partagé (une lecture par minute au plus pour toutes les visites).
export async function SystemesActifs({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await connection();
  const [fixtures, magasin, parametres, ilesSuivies] = await Promise.all([
    fixturesDeLaRequete(),
    cookies(),
    searchParams,
    ilesSuiviesCourantes(),
  ]);
  const flux = await fluxNhc(fixtures.nhc);
  const systemes = flux.etat === "ok" ? flux.systemes : [];
  // Comme sur l'accueil (US-24) : les îles du compte, sinon l'île mémorisée sur le téléphone.
  const memorisee = ileDuCookie(magasin.get(COOKIE_ILE)?.value);
  const iles = ilesSuivies.length > 0 ? ilesSuivies : memorisee ? [memorisee] : [];
  const demandee = typeof parametres.ile === "string" ? trouverIle(parametres.ile) : undefined;
  const [previsions, depart] = await Promise.all([
    fixtures.nhc ? previsionsFixture(fixtures.nhc) : chargerPrevisions(systemes, previsionEnCache),
    departCarte(iles, demandee, systemes, fixtures),
  ]);
  const ilesMontrees = depart && !iles.includes(depart) ? [...iles, depart] : iles;
  const carte = flux.etat === "ok" && (
    <div className="flex flex-col gap-2">
      <SelecteurIle />
      <LegendeCercle />
      <CarteSystemes
        systemes={systemes}
        previsions={previsions}
        // US-23 : les côtes de la carte de secours, découpées ici pour rester hors du navigateur.
        terres={terresCarteSimplifiee(systemes, Object.values(previsions))}
        terresParIle={terresAutourDesIles(ilesMontrees, systemes, previsions)}
      />
    </div>
  );
  const liste = <ListeSystemes langue={await langueDeLaPage()} flux={flux} previsions={previsions} />;
  // US-14 : l'essentiel avant la carte. Un compte qui suit une île a déjà son résumé en haut de
  // la page ; pour un visiteur, l'essentiel est la liste des systèmes, sauf s'il vient de la page
  // d'une île pour la voir sur la carte (US-28).
  return (
    <FournisseurIleCarte slugs={iles.map(({ slug }) => slug)} depart={depart?.slug}>
      {ilesSuivies.length > 0 || demandee ? (
        <>
          {carte}
          {liste}
        </>
      ) : (
        <>
          {liste}
          {carte}
        </>
      )}
    </FournisseurIleCarte>
  );
}
