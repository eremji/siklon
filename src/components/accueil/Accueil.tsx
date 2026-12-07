import { Lien } from "@/components/langue/Lien";
import type { Ile } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import type { EtatFlux } from "@/lib/nhc/client";
import type { AlerteIle } from "@/lib/partage/ile";
import { ACCUEIL } from "@/lib/textes/accueil";
import { BlocConsigneIle } from "./BlocConsigneIle";
import { ChoixIle } from "./ChoixIle";
import { RienASignaler } from "./RienASignaler";

/**
 * US-24 (#197) : l'onglet Accueil. En haut, le bloc de chaque île (suivies avec un compte, choisie
 * sur le téléphone sans compte) ; sans île, le choix de l'île. Dessous, l'état de l'Atlantique.
 */
export function Accueil({ iles, compte, flux, maintenant, langue }: {
  iles: { ile: Ile; alerte: AlerteIle }[];
  compte: boolean;
  flux: EtatFlux;
  maintenant: Date;
  langue: Langue;
}) {
  const textes = ACCUEIL[langue];
  const [premiere] = iles;
  const calme = flux.etat === "ok" && flux.systemes.length === 0;
  return (
    <>
      {iles.map(({ ile, alerte }) => (
        <BlocConsigneIle key={ile.slug} ile={ile} alerte={alerte} langue={langue} />
      ))}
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
        <RienASignaler luLe={flux.luLe} maintenant={maintenant} ile={premiere?.ile} langue={langue} />
      ) : (
        // Systèmes actifs, ou flux NHC indisponible : la carte dit ce qu'on sait (US-25 détaillera).
        <Lien href="/carte" className="flex min-h-11 items-center text-base font-bold text-accent underline underline-offset-4">
          {textes.carte}
        </Lien>
      )}
    </>
  );
}
