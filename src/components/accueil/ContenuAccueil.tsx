import { cookies } from "next/headers";
import { connection } from "next/server";
import { COOKIE_ILE, ileDuCookie } from "@/lib/accueil/ileChoisie";
import { ilesSuiviesCourantes } from "@/lib/accueil/ilesSuiviesCourantes";
import { alerteDeLIle, fixturesDeLaRequete } from "@/lib/accueil/lectures";
import type { Langue } from "@/lib/langues";
import { fluxNhc } from "@/lib/nhc/lecture";
import { Accueil } from "./Accueil";

/**
 * US-24 (#197) : lectures de l'onglet Accueil, à la requête. Les îles suivies du compte, sinon l'île
 * choisie sur le téléphone (cookie) ; leurs alertes et le flux NHC par les caches partagés.
 */
export async function ContenuAccueil({ langue }: { langue: Langue }) {
  await connection();
  const [suivies, magasin, fixtures] = await Promise.all([ilesSuiviesCourantes(), cookies(), fixturesDeLaRequete()]);
  const choisie = ileDuCookie(magasin.get(COOKIE_ILE)?.value);
  const iles = suivies.length > 0 ? suivies : choisie ? [choisie] : [];
  const [flux, alertes] = await Promise.all([fluxNhc(fixtures.nhc), Promise.all(iles.map((ile) => alerteDeLIle(ile, fixtures)))]);
  return (
    <Accueil
      iles={iles.map((ile, rang) => ({ ile, alerte: alertes[rang]! }))}
      compte={suivies.length > 0}
      flux={flux}
      maintenant={new Date()}
      langue={langue}
    />
  );
}
