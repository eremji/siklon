import { cookies } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { compteChecklist } from "@/components/checklist/compteChecklist";
import { ResumeSaison } from "@/components/saisons/ResumeSaison";
import { ileEnAction } from "@/lib/accueil/ecranAction";
import { COOKIE_ILE, ileDuCookie } from "@/lib/accueil/ileChoisie";
import { ilesSuiviesCourantes } from "@/lib/accueil/ilesSuiviesCourantes";
import { alerteDeLIle, fixturesDeLaRequete } from "@/lib/accueil/lectures";
import { filDesIlesEnCache } from "@/lib/db/filEnCache";
import type { Langue } from "@/lib/langues";
import { fluxNhc, positionsNhc } from "@/lib/nhc/lecture";
import type { NomFixture } from "@/lib/nhc/source";
import { chargerBilans } from "@/lib/saisons/chargement";
import { Accueil } from "./Accueil";

/**
 * US-24 (#197) : lectures de l'onglet Accueil, à la requête. Les îles suivies du compte, sinon l'île
 * choisie sur le téléphone (cookie) ; leurs alertes et le flux NHC par les caches partagés. En rouge
 * ou en violet, les gestes cochés de l'utilisateur pour l'écran d'action (US-26). Les positions
 * prévues des systèmes actifs, pour dire leur passage en mots (US-25). L'historique des alertes des
 * îles, pour le fil de ce qui a changé (US-29) ; une base illisible n'empêche jamais l'accueil.
 * Le résumé de la saison (US-18) se charge à part, sans texte d'attente : il ne retarde jamais la consigne.
 */
export async function ContenuAccueil({ langue }: { langue: Langue }) {
  await connection();
  const [suivies, magasin, fixtures] = await Promise.all([ilesSuiviesCourantes(), cookies(), fixturesDeLaRequete()]);
  const choisie = ileDuCookie(magasin.get(COOKIE_ILE)?.value);
  const iles = suivies.length > 0 ? suivies : choisie ? [choisie] : [];
  const [flux, alertes, changements] = await Promise.all([
    fluxNhc(fixtures.nhc),
    Promise.all(iles.map((ile) => alerteDeLIle(ile, fixtures))),
    iles.length > 0 ? filDesIlesEnCache(iles.map(({ slug }) => slug).sort()).catch(() => null) : [],
  ]);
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
      changements={changements}
      maintenant={new Date()}
      saison={
        <Suspense fallback={null}>
          <SaisonAccueil fixture={fixtures.nhc} langue={langue} />
        </Suspense>
      }
      langue={langue}
    />
  );
}

/** US-18, livraison 3 : la plus récente saison de la page « Saisons » ; rien si sa lecture échoue. */
async function SaisonAccueil({ fixture, langue }: { fixture: NomFixture | null; langue: Langue }) {
  const lus = await chargerBilans(fixture).catch(() => null);
  const premier = lus?.bilans[0];
  return premier ? <ResumeSaison affiche={premier} versionHurdat2={lus.versionHurdat2} langue={langue} /> : null;
}
