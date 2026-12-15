import type { CompteChecklist } from "@/components/checklist/Checklist";
import { ListeChangements } from "@/components/fil/ListeChangements";
import { Lien } from "@/components/langue/Lien";
import { ileEnAction } from "@/lib/accueil/ecranAction";
import type { Changement } from "@/lib/fil/changements";
import type { Ile } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import type { EtatFlux } from "@/lib/nhc/client";
import { libelleHeureAntilles } from "@/lib/nhc/fraicheur";
import type { PositionsPrevues } from "@/lib/nhc/positions";
import type { AlerteIle } from "@/lib/partage/ile";
import { ACCUEIL } from "@/lib/textes/accueil";
import { FIL } from "@/lib/textes/fil";
import { BlocConsigneIle } from "./BlocConsigneIle";
import { ChoixIle } from "./ChoixIle";
import { EcranAction } from "./EcranAction";
import { RienASignaler } from "./RienASignaler";
import { SystemesProches } from "./SystemesProches";

/** Gestes cochés et masqués d'un utilisateur connecté, et l'action qui coche (US-08). */
export type EtatGestes = Pick<NonNullable<CompteChecklist>, "coches" | "masques" | "cocher">;

/**
 * US-24 (#197) : l'onglet Accueil. En haut, le bloc de chaque île (suivies avec un compte, choisie
 * sur le téléphone sans compte) ; sans île, le choix de l'île. Dessous, l'état de l'Atlantique.
 * US-26 (#199) : en vigilance rouge ou violette, l'île la plus grave passe en tête en écran d'action,
 * avec ses premiers gestes ; viennent ensuite les autres îles, puis les systèmes.
 * US-25 (#198) : les systèmes, c'est le passage dit en mots du plus proche de l'île en tête.
 * US-29 (#202) : sous les systèmes, les deux derniers changements d'alerte des îles affichées.
 */
export function Accueil({ iles, compte, gestes, flux, positions, changements, maintenant, langue }: {
  iles: { ile: Ile; alerte: AlerteIle }[];
  compte: boolean;
  /** Gestes de l'utilisateur connecté, lus seulement pour l'écran d'action ; null sinon. */
  gestes: EtatGestes | null;
  flux: EtatFlux;
  /** Positions prévues des systèmes actifs, par identifiant (US-25). */
  positions: Record<string, PositionsPrevues>;
  /** Changements d'alerte des îles affichées, du plus récent au plus ancien ; null si l'historique est illisible. */
  changements?: Changement[] | null;
  maintenant: Date;
  langue: Langue;
}) {
  const textes = ACCUEIL[langue];
  const [premiere] = iles;
  const calme = flux.etat === "ok" && flux.systemes.length === 0;
  const action = ileEnAction(iles.map(({ alerte }) => alerte));
  const enTete = action && iles[action.rang];
  const ileSystemes = enTete ? enTete.ile : premiere?.ile;
  const fil = changements && changements.length > 0 && <FilAccueil changements={changements} langue={langue} />;
  return (
    <>
      {action && enTete && (
        <EcranAction ile={enTete.ile} alerte={enTete.alerte} etape={action.etape} gestes={gestes} langue={langue} />
      )}
      {iles.map(({ ile, alerte }) =>
        ile === enTete?.ile ? null : <BlocConsigneIle key={ile.slug} ile={ile} alerte={alerte} langue={langue} />,
      )}
      {!premiere && (
        <section aria-labelledby="titre-choix" className="flex flex-col gap-3 rounded-3xl bg-surface p-6">
          <h2 id="titre-choix" className="text-2xl font-bold">
            {textes.choix.titre}
          </h2>
          <p className="text-base">{textes.choix.explication}</p>
          <ChoixIle langue={langue} />
        </section>
      )}
      {premiere && !compte && (
        <details className="rounded-2xl bg-surface px-4">
          <summary className="flex min-h-11 cursor-pointer items-center text-base font-bold text-accent">
            {textes.choix.changer}
          </summary>
          <div className="pb-4">
            <ChoixIle langue={langue} ileChoisie={premiere.ile.slug} />
          </div>
        </details>
      )}
      {calme ? (
        <>
          <RienASignaler luLe={flux.luLe} maintenant={maintenant} ile={premiere?.ile} langue={langue} />
          {fil}
        </>
      ) : (
        <>
          {flux.etat === "ok" && ileSystemes && (
            <SystemesProches
              ile={ileSystemes}
              systemes={flux.systemes}
              rejetes={flux.rejetes}
              positions={positions}
              maintenant={maintenant}
              langue={langue}
            />
          )}
          {fil}
          {/* Systèmes actifs, ou flux NHC indisponible : la carte dit ce qu'on sait. */}
          <Lien href="/carte" className="flex min-h-11 items-center text-base font-bold text-accent underline underline-offset-4">
            {textes.carte}
          </Lien>
        </>
      )}
    </>
  );
}

/** US-29 (#202) : les deux derniers changements, sous leur titre, avec le fuseau de leurs heures. */
function FilAccueil({ changements, langue }: { changements: Changement[]; langue: Langue }) {
  const textes = FIL[langue];
  return (
    <section aria-labelledby="titre-fil-accueil" className="flex flex-col gap-1">
      <h2 id="titre-fil-accueil" className="text-xl font-bold">
        {textes.titre}
      </h2>
      <ListeChangements changements={changements} limite={2} langue={langue} />
      <p className="text-sm text-muted">{textes.heures(libelleHeureAntilles(langue))}</p>
    </section>
  );
}
