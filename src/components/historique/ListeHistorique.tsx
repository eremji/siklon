import { Lien } from "@/components/langue/Lien";
import { RADIUS_IMPACT_KM } from "@/lib/constantes";
import type { EntreeHistorique } from "@/lib/db/historique";
import { formaterDate, formaterDistance, formaterVent, libelleCategorie, nomTempete } from "@/lib/historique/formatage";
import { type Ile, nomVille } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { HISTORIQUE } from "@/lib/textes/historique";

export function ListeHistorique({
  entrees,
  ile,
  langue,
}: {
  entrees: readonly EntreeHistorique[];
  ile: Ile;
  langue: Langue;
}) {
  const textes = HISTORIQUE[langue].liste;
  if (entrees.length === 0) {
    return (
      <p className="rounded-2xl bg-surface p-4 text-base">
        {textes.aucun(RADIUS_IMPACT_KM, nomVille(ile, langue))}
      </p>
    );
  }

  return (
    <ol className="flex flex-col divide-y divide-soft border-y border-soft">
      {entrees.map((entree) => (
        <li key={entree.tempeteId} className="flex flex-col gap-1 py-3">
          <Lien
            href={`/historique/${entree.tempeteId}?ile=${ile.slug}`}
            className="flex min-h-11 items-center text-accent underline underline-offset-4"
          >
            <h3 className="text-lg font-bold">
              {nomTempete(entree.nom, entree.tempeteId, langue)} <span className="font-normal tabular-nums">{entree.annee}</span>
            </h3>
          </Lien>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-base">
            <dt className="text-muted">{textes.intensite}</dt>
            <dd className="flex flex-wrap gap-x-2">
              <span className="font-bold">{libelleCategorie(entree.categorie, langue)}</span>
              {entree.ventMaxKt !== null && <span className="tabular-nums">{formaterVent(entree.ventMaxKt, langue)}</span>}
            </dd>
            <dt className="text-muted">{textes.distance}</dt>
            <dd className="tabular-nums">{formaterDistance(entree.distanceMinKm, langue)}</dd>
            <dt className="text-muted">{textes.passage}</dt>
            <dd>{formaterDate(entree.horodatage, ile.fuseau, langue)}</dd>
          </dl>
        </li>
      ))}
    </ol>
  );
}
