import { ileCatnat } from "@/lib/catnat/referentiel";
import { PERIODE_BILAN_CATNAT_ANS, RADIUS_WATCH_KM } from "@/lib/constantes";
import type { BilanCatnat as Bilan } from "@/lib/db/catnat";
import { formaterDate } from "@/lib/historique/formatage";
import { type Ile, nomIle, nomVille } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { HISTORIQUE } from "@/lib/textes/historique";
import { URL_SOURCE_CATNAT } from "./BlocCatnat";

const CLASSE_LIEN = "inline-flex min-h-11 items-center text-accent underline underline-offset-4";

/** Date civile AAAA-MM-JJ en toutes lettres : midi UTC, pour ne jamais changer de jour. */
const formaterJour = (jour: string, langue: Langue) => formaterDate(new Date(`${jour}T12:00:00Z`), "UTC", langue);

/**
 * Bilan des arrêtés de catastrophe naturelle (US-20) sur la page historique d'une île : arrêtés liés aux cyclones
 * publiés au Journal officiel depuis `depuis` (AAAA-MM-JJ, `PERIODE_BILAN_CATNAT_ANS` ans plus tôt) et date du
 * dernier. `bilan` : null si aucun import n'a encore eu lieu. Rien pour une île non française.
 */
export function BilanCatnat({
  langue,
  ile,
  depuis,
  bilan,
}: {
  langue: Langue;
  ile: Ile;
  depuis: string;
  bilan: Bilan | null | "indisponible";
}) {
  if (!ileCatnat(ile)) return null;
  const t = HISTORIQUE[langue].catnat;
  const lu = bilan === "indisponible" ? null : bilan;

  let phrases: string[];
  if (bilan === "indisponible") phrases = [t.indisponible];
  else if (bilan === null) phrases = [t.pasEncore];
  else if (!bilan.iles.includes(ile.slug)) phrases = [t.horsBase(nomIle(ile, langue))];
  else {
    const dernier = bilan.dernier === null ? null : formaterJour(bilan.dernier, langue);
    phrases = [
      t.bilan(formaterJour(depuis, langue), PERIODE_BILAN_CATNAT_ANS, bilan.nombre, dernier),
      t.explicationBilan(RADIUS_WATCH_KM, nomVille(ile, langue)),
    ];
  }

  return (
    <section aria-label={t.titre} className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
      <h2 className="text-xl font-bold">{t.titre}</h2>
      {phrases.map((phrase) => (
        <p key={phrase} className="text-base">
          {phrase}
        </p>
      ))}
      {lu && (
        <div className="flex flex-col text-sm text-muted">
          <p>{t.source(formaterJour(lu.millesime, langue))}</p>
          <a href={URL_SOURCE_CATNAT} className={CLASSE_LIEN}>
            {t.lien}
          </a>
        </div>
      )}
    </section>
  );
}
