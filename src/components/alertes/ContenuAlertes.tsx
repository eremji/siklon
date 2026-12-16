import { cookies } from "next/headers";
import { connection } from "next/server";
import { COOKIE_ILE, ileDuCookie } from "@/lib/accueil/ileChoisie";
import { ilesSuiviesCourantes } from "@/lib/accueil/ilesSuiviesCourantes";
import { fixturesDeLaRequete } from "@/lib/accueil/lectures";
import { filDesIlesEnCache } from "@/lib/db/filEnCache";
import { filtreDepuisRecherche, systemesDuFil } from "@/lib/fil/changements";
import { trouverIle } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { fluxNhc } from "@/lib/nhc/lecture";
import { nomComplet } from "@/lib/partage/texte";
import { FilAlertes } from "./FilAlertes";

/**
 * US-29 (#202), livraison 2 : lectures de l'onglet Alertes, à la requête. Les îles suivies du compte,
 * sinon l'île choisie sur le téléphone (décision 7 de la refonte G) ; leur fil (alertes et événements des systèmes) ;
 * le flux NHC, pour nommer les systèmes encore actifs. Une base illisible n'empêche pas la page.
 * Une île du référentiel demandée par `?ile=` sans être suivie est lue aussi et ajoutée en dernier
 * (décision du porteur du 2026-12-16, #206) : les îles suivies ne changent pas.
 */
export async function ContenuAlertes({ langue, recherche }: {
  langue: Langue;
  recherche: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [suivies, magasin, fixtures, parametres] = await Promise.all([ilesSuiviesCourantes(), cookies(), fixturesDeLaRequete(), recherche]);
  const choisie = ileDuCookie(magasin.get(COOKIE_ILE)?.value);
  const habituelles = suivies.length > 0 ? suivies : choisie ? [choisie] : [];
  const demandee = typeof parametres.ile === "string" ? trouverIle(parametres.ile) : undefined;
  const horsSuivi = demandee && !habituelles.some(({ slug }) => slug === demandee.slug) ? demandee : undefined;
  const iles = horsSuivi ? [...habituelles, horsSuivi] : habituelles;
  const [flux, changements] = await Promise.all([
    fluxNhc(fixtures.nhc),
    iles.length > 0 ? filDesIlesEnCache(iles.map(({ slug }) => slug).sort()).catch(() => null) : [],
  ]);
  const ids = changements ? systemesDuFil(changements) : [];
  const actifs = flux.etat === "ok" ? flux.systemes : [];
  // Un système qui n'est plus actif garde son identifiant NHC : aucun nom deviné.
  const systemes = ids.map((id) => {
    const actif = actifs.find((systeme) => systeme.id === id);
    return { id, nom: actif ? nomComplet(actif, langue) : id.toUpperCase() };
  });
  const filtre = filtreDepuisRecherche(parametres, iles.map(({ slug }) => slug), ids);
  return (
    <FilAlertes iles={iles} systemes={systemes} changements={changements} filtre={filtre} langue={langue} horsSuivi={horsSuivi} />
  );
}
