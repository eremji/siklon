import type { ReactNode } from "react";
import type { CompteChecklist } from "@/components/checklist/Checklist";
import { ListeChangements } from "@/components/fil/ListeChangements";
import { Lien } from "@/components/langue/Lien";
import { ileEnAction } from "@/lib/accueil/ecranAction";
import { ordreDesIles } from "@/lib/gravite";
import type { Changement } from "@/lib/fil/changements";
import { type Ile, nomIle } from "@/lib/iles";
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
import { LigneIle } from "./LigneIle";
import { RienASignaler } from "./RienASignaler";
import { SystemesProches } from "./SystemesProches";

/** Gestes cochés et masqués d'un utilisateur connecté, et l'action qui coche (US-08). */
export type EtatGestes = Pick<NonNullable<CompteChecklist>, "coches" | "masques" | "cocher">;

/**
 * US-24 (#197) : l'onglet Accueil. En haut, le bloc de chaque île (suivies avec un compte, choisie
 * sur le téléphone sans compte) ; sans île, le choix de l'île. Dessous, l'état de l'Atlantique.
 * US-26 (#199) : en vigilance rouge ou violette, l'île la plus grave passe en tête en écran d'action,
 * avec ses premiers gestes ; viennent ensuite les autres îles, puis les systèmes.
 * US-24, livraison 2 (décisions du 2026-12-15) : sous chaque île, le passage en mots de son système
 * le plus proche (US-25), puis ses deux derniers changements d'alerte (US-29) ; après les îles, un
 * seul lien « Tout le fil » vers l'onglet Alertes (US-29, livraison 2). Sans système actif,
 * « Rien à signaler » vient une seule fois, après les îles.
 * US-27 (#200) : les îles sont classées par gravité (échelle Siklon) ; seule la plus grave garde ce
 * groupe, les autres suivent sous « Vos autres îles » en lignes compactes (décisions du 2026-12-15).
 * US-18, livraison 3 (décision du 2026-12-16) : en dernier, le résumé de la saison, jamais sur l'écran d'action.
 */
export function Accueil({ iles, compte, gestes, flux, positions, changements, maintenant, saison, langue }: {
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
  /** Résumé de la saison (US-18), chargé à part pour ne jamais retarder la consigne. */
  saison?: ReactNode;
  langue: Langue;
}) {
  const textes = ACCUEIL[langue];
  const [premiere] = iles;
  const calme = flux.etat === "ok" && flux.systemes.length === 0;
  // US-27 : de la plus menacée à la moins menacée (échelle Siklon, `ordreDesIles`).
  const [enTete, ...autres] = ordreDesIles(iles, flux.etat === "ok" ? flux.systemes : [], positions);
  // US-26 : l'écran d'action, seulement pour l'île en tête.
  const action = enTete && ileEnAction([enTete.alerte]);
  const siens = enTete ? (changements?.filter((changement) => changement.ile === enTete.ile.slug) ?? []) : [];
  // US-29, livraison 2 : un seul lien vers l'onglet Alertes, après les îles, s'il y a un fil.
  const filAffiche = iles.some(({ ile }) => changements?.some((changement) => changement.ile === ile.slug));
  return (
    <>
      {enTete &&
        (action ? (
          <EcranAction ile={enTete.ile} alerte={enTete.alerte} etape={action.etape} gestes={gestes} langue={langue} />
        ) : (
          <BlocConsigneIle ile={enTete.ile} alerte={enTete.alerte} langue={langue} />
        ))}
      {enTete && flux.etat === "ok" && !calme && (
        <SystemesProches
          ile={enTete.ile}
          systemes={flux.systemes}
          rejetes={flux.rejetes}
          positions={positions}
          maintenant={maintenant}
          langue={langue}
        />
      )}
      {enTete && siens.length > 0 && <FilAccueil ile={enTete.ile} changements={siens} langue={langue} />}
      {autres.length > 0 && (
        <section aria-labelledby="titre-autres-iles" className="flex flex-col gap-2">
          <h2 id="titre-autres-iles" className="text-xl font-bold">
            {textes.autres.titre} <span className="text-base font-normal text-muted">{textes.autres.parGravite}</span>
          </h2>
          <ul className="border-t border-soft">
            {autres.map(({ ile, alerte }) => (
              <LigneIle key={ile.slug} ile={ile} alerte={alerte} flux={flux} positions={positions} maintenant={maintenant} langue={langue} />
            ))}
          </ul>
          <p className="text-sm text-muted">{textes.autres.ordre}</p>
        </section>
      )}
      {filAffiche && (
        <Lien href="/alertes" className="flex min-h-11 items-center self-start text-base font-bold text-accent underline underline-offset-4">
          {FIL[langue].toutLeFil}
        </Lien>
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
        <RienASignaler luLe={flux.luLe} maintenant={maintenant} ile={enTete?.ile} langue={langue} />
      ) : (
        /* Systèmes actifs, ou flux NHC indisponible : la carte dit ce qu'on sait. */
        <Lien href="/carte" className="flex min-h-11 items-center text-base font-bold text-accent underline underline-offset-4">
          {textes.carte}
        </Lien>
      )}
      {!action && saison}
    </>
  );
}

/**
 * US-29 (#202) : les deux derniers changements d'une île, sous leur titre, avec le fuseau de leurs
 * heures. Le nom de l'île complète le titre pour les lecteurs d'écran : une section par île.
 */
function FilAccueil({ ile, changements, langue }: { ile: Ile; changements: Changement[]; langue: Langue }) {
  const textes = FIL[langue];
  const titre = `titre-fil-${ile.slug}`;
  return (
    <section aria-labelledby={titre} className="flex flex-col gap-1">
      <h2 id={titre} className="text-xl font-bold">
        {textes.titre}
        {" "}<span className="sr-only">· {nomIle(ile, langue)}</span>
      </h2>
      <ListeChangements changements={changements} limite={2} langue={langue} />
      <p className="text-sm text-muted">{textes.heures(libelleHeureAntilles(langue))}</p>
    </section>
  );
}
