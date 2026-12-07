import { Lien } from "@/components/langue/Lien";
import { saisonEnCours } from "@/lib/accueil/saison";
import type { Ile } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { formaterHeureAntilles } from "@/lib/nhc/fraicheur";
import { ACCUEIL } from "@/lib/textes/accueil";
import { ALERTE } from "@/lib/textes/alerte";

/** US-24 (#197) : aucun système actif. Heure de la dernière vérification NHC et conseil de saison. */
export function RienASignaler({ luLe, maintenant, ile, langue }: { luLe: string; maintenant: Date; ile?: Ile; langue: Langue }) {
  const textes = ACCUEIL[langue].calme;
  return (
    <section aria-labelledby="titre-calme" className="flex flex-col gap-2 rounded-3xl bg-surface p-6">
      <h2 id="titre-calme" className="text-2xl font-bold">
        {textes.titre}
      </h2>
      <p className="text-base">{textes.explication}</p>
      <p className="text-sm text-muted">{textes.verification(formaterHeureAntilles(luLe, langue), ALERTE[langue].vigilance.fuseau)}</p>
      <p className="text-base font-bold">{saisonEnCours(maintenant) ? textes.enSaison : textes.horsSaison}</p>
      {ile && (
        <Lien
          href={`/iles/${ile.slug}/checklist`}
          className="flex min-h-11 items-center self-start text-base font-bold text-accent underline underline-offset-4"
        >
          {textes.kit}
        </Lien>
      )}
    </section>
  );
}
