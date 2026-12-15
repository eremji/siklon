import { cookies } from "next/headers";
import { connection } from "next/server";
import { COOKIE_ILE, ileDuCookie } from "@/lib/accueil/ileChoisie";
import { ilesSuiviesCourantes } from "@/lib/accueil/ilesSuiviesCourantes";
import { fixturesDeLaRequete } from "@/lib/accueil/lectures";
import { periodesDesIlesEnCache } from "@/lib/db/filEnCache";
import { changementsDepuisPeriodes, filtreDepuisRecherche, systemesDuFil } from "@/lib/fil/changements";
import type { Langue } from "@/lib/langues";
import { fluxNhc } from "@/lib/nhc/lecture";
import { nomComplet } from "@/lib/partage/texte";
import { FilAlertes } from "./FilAlertes";

/**
 * US-29 (#202), livraison 2 : lectures de l'onglet Alertes, à la requête. Les îles suivies du compte,
 * sinon l'île choisie sur le téléphone (décision 7 de la refonte G) ; l'historique de leurs alertes ;
 * le flux NHC, pour nommer les systèmes encore actifs. Une base illisible n'empêche pas la page.
 */
export async function ContenuAlertes({ langue, recherche }: {
  langue: Langue;
  recherche: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [suivies, magasin, fixtures, parametres] = await Promise.all([ilesSuiviesCourantes(), cookies(), fixturesDeLaRequete(), recherche]);
  const choisie = ileDuCookie(magasin.get(COOKIE_ILE)?.value);
  const iles = suivies.length > 0 ? suivies : choisie ? [choisie] : [];
  const [flux, periodes] = await Promise.all([
    fluxNhc(fixtures.nhc),
    iles.length > 0 ? periodesDesIlesEnCache(iles.map(({ slug }) => slug).sort()).catch(() => null) : [],
  ]);
  const changements = periodes && changementsDepuisPeriodes(periodes);
  const ids = changements ? systemesDuFil(changements) : [];
  const actifs = flux.etat === "ok" ? flux.systemes : [];
  // Un système qui n'est plus actif garde son identifiant NHC : aucun nom deviné.
  const systemes = ids.map((id) => {
    const actif = actifs.find((systeme) => systeme.id === id);
    return { id, nom: actif ? nomComplet(actif, langue) : id.toUpperCase() };
  });
  const filtre = filtreDepuisRecherche(parametres, iles.map(({ slug }) => slug), ids);
  return <FilAlertes iles={iles} systemes={systemes} changements={changements} filtre={filtre} langue={langue} />;
}
