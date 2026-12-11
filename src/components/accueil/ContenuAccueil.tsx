import { cookies } from "next/headers";
import { connection } from "next/server";
import { compteChecklist } from "@/components/checklist/compteChecklist";
import { ileEnAction } from "@/lib/accueil/ecranAction";
import { COOKIE_ILE, ileDuCookie } from "@/lib/accueil/ileChoisie";
import { ilesSuiviesCourantes } from "@/lib/accueil/ilesSuiviesCourantes";
import { alerteDeLIle, fixturesDeLaRequete } from "@/lib/accueil/lectures";
import type { Langue } from "@/lib/langues";
import { fluxNhc, positionsNhc } from "@/lib/nhc/lecture";
import { Accueil } from "./Accueil";

/**
 * US-24 (#197) : lectures de l'onglet Accueil, à la requête. Les îles suivies du compte, sinon l'île
 * choisie sur le téléphone (cookie) ; leurs alertes et le flux NHC par les caches partagés. En rouge
 * ou en violet, les gestes cochés de l'utilisateur pour l'écran d'action (US-26). Les positions
 * prévues des systèmes actifs, pour dire leur passage en mots (US-25).
 */
export async function ContenuAccueil({ langue }: { langue: Langue }) {
  await connection();
  const [suivies, magasin, fixtures] = await Promise.all([ilesSuiviesCourantes(), cookies(), fixturesDeLaRequete()]);
  const choisie = ileDuCookie(magasin.get(COOKIE_ILE)?.value);
  const iles = suivies.length > 0 ? suivies : choisie ? [choisie] : [];
  const [flux, alertes] = await Promise.all([fluxNhc(fixtures.nhc), Promise.all(iles.map((ile) => alerteDeLIle(ile, fixtures)))]);
  const systemes = flux.etat === "ok" ? flux.systemes : [];
  // Les gestes cochés ne sont lus que pour l'écran d'action (US-26) : en rouge ou en violet.
  const [positions, gestes] = await Promise.all([
    positionsNhc(fixtures.nhc, systemes),
    ileEnAction(alertes) ? compteChecklist() : null,
  ]);
  return (
    <Accueil
      iles={iles.map((ile, rang) => ({ ile, alerte: alertes[rang]! }))}
      compte={suivies.length > 0}
      gestes={gestes}
      flux={flux}
      positions={positions}
      maintenant={new Date()}
      langue={langue}
    />
  );
}
