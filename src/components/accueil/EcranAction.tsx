import { TuileGeste } from "@/components/checklist/TuileGeste";
import { Lien } from "@/components/langue/Lien";
import { type EtapeAction, gestesEcranAction } from "@/lib/accueil/ecranAction";
import { CHECKLISTS, SOURCES } from "@/lib/checklist/contenu";
import type { Ile } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import type { AlerteIle } from "@/lib/partage/ile";
import { ACCUEIL } from "@/lib/textes/accueil";
import { CHECKLIST } from "@/lib/textes/checklist";
import type { EtatGestes } from "./Accueil";
import { BlocConsigneIle } from "./BlocConsigneIle";

/**
 * US-26 (#199) : l'écran d'action de l'accueil, quand l'île la plus grave est en vigilance rouge ou
 * violette (ou sous avertissement NHC). Le bloc de l'île sans ornement, la consigne et le délai en
 * grand, les premiers gestes à cocher, puis le lien vers la liste complète.
 */
export function EcranAction({ ile, alerte, etape, gestes, langue }: {
  ile: Ile;
  alerte: AlerteIle;
  etape: EtapeAction;
  /** Gestes cochés et masqués de l'utilisateur connecté ; null pour un visiteur. */
  gestes: EtatGestes | null;
  langue: Langue;
}) {
  const textes = ACCUEIL[langue].action;
  const liste = CHECKLIST[langue].liste;
  const { premiers, total } = gestesEcranAction(etape, langue, gestes?.masques ?? []);
  // Le délai de la préfecture ne vaut que pour la vigilance Météo-France, pas pour un avertissement NHC.
  const delai = alerte.source === "meteo-france" ? CHECKLISTS[langue][etape].delai : undefined;
  const resume = delai ? `${delai.texte} (${SOURCES[langue][delai.source].auteur})` : null;
  return (
    <>
      <BlocConsigneIle ile={ile} alerte={alerte} langue={langue} resume={resume} />
      <section aria-labelledby="titre-gestes-accueil" className="flex flex-col gap-3">
        <h2 id="titre-gestes-accueil" className="text-2xl font-bold">
          {textes.gestes}
        </h2>
        <ul aria-label={textes.gestes} className="flex flex-col gap-2">
          {premiers.map((element) => (
            <TuileGeste
              key={element.id}
              element={element}
              langue={langue}
              idBase={`accueil-${element.id}`}
              coche={gestes ? { initiale: gestes.coches.includes(element.id), cocher: gestes.cocher } : undefined}
            />
          ))}
        </ul>
        <p className="text-sm text-muted">{liste.titresCourts}</p>
        <Lien
          href={`/iles/${ile.slug}/checklist`}
          className="flex min-h-12 items-center justify-center rounded-full bg-accent px-6 text-base font-bold text-on-accent"
        >
          {textes.voirTout(total)}
        </Lien>
        {!gestes && (
          <Lien
            href="/compte/connexion"
            className="flex min-h-11 items-center text-base font-bold text-accent underline underline-offset-4"
          >
            {liste.connexion}
          </Lien>
        )}
      </section>
    </>
  );
}
