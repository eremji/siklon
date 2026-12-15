import type { ArreteCatnat } from "@/lib/catnat/parseur";
import type { PeriodeLocale } from "@/lib/catnat/rapprochement";
import { ileCatnat, TYPES_CATNAT } from "@/lib/catnat/referentiel";
import { DELAI_DECLARATION_CATNAT_JOURS, RADIUS_WATCH_KM } from "@/lib/constantes";
import type { ArretesLus } from "@/lib/db/catnat";
import { formaterDate } from "@/lib/historique/formatage";
import { type Ile, nomIle, nomVille } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { HISTORIQUE } from "@/lib/textes/historique";

export const URL_SOURCE_CATNAT =
  "https://www.data.gouv.fr/datasets/base-nationale-de-gestion-assistee-des-procedures-administratives-relatives-aux-risques-gaspar";
// Page officielle qui fixe le délai de déclaration (DELAI_DECLARATION_CATNAT_JOURS).
const URL_ASSUREUR = "https://www.service-public.gouv.fr/particuliers/vosdroits/F3076";

const CLASSE_LIEN = "inline-flex min-h-11 items-center text-accent underline underline-offset-4";

/** Date civile AAAA-MM-JJ en toutes lettres : midi UTC, pour ne jamais changer de jour. */
const formaterJour = (jour: string, langue: Langue) => formaterDate(new Date(`${jour}T12:00:00Z`), "UTC", langue);

interface GroupeArrete {
  signature: string;
  jo: string;
  types: { type: ArreteCatnat["type"]; communes: string[] }[];
}

/** Regroupe les lignes par arrêté (du plus ancien au Journal officiel), puis par type, communes triées. */
function grouper(arretes: readonly ArreteCatnat[]): GroupeArrete[] {
  const groupes = new Map<string, { signature: string; jo: string; communes: Map<ArreteCatnat["type"], Set<string>> }>();
  for (const a of arretes) {
    const cle = `${a.datePublicationJo}|${a.idGaspar}|${a.dateSignature}`;
    const groupe = groupes.get(cle) ?? { signature: a.dateSignature, jo: a.datePublicationJo, communes: new Map() };
    groupes.set(cle, groupe);
    groupe.communes.set(a.type, (groupe.communes.get(a.type) ?? new Set()).add(a.commune));
  }
  return [...groupes]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, { signature, jo, communes }]) => ({
      signature,
      jo,
      types: TYPES_CATNAT.flatMap((type) => {
        const liste = communes.get(type);
        return liste ? [{ type, communes: [...liste].sort((x, y) => x.localeCompare(y, "fr")) }] : [];
      }),
    }));
}

/**
 * Bloc « Catastrophe naturelle » (US-20) : communes de l'île reconnues pour un événement qui recoupe le passage
 * du cyclone (`periode` : jours locaux où le centre était à moins de `RADIUS_WATCH_KM`, null s'il n'y est pas venu).
 * `arretes` : null si aucun import n'a encore eu lieu. Rien pour une île non française.
 */
export function BlocCatnat({
  langue,
  ile,
  periode,
  arretes,
}: {
  langue: Langue;
  ile: Ile;
  periode: PeriodeLocale | null;
  arretes: ArretesLus | null | "indisponible";
}) {
  if (!ileCatnat(ile)) return null;
  const t = HISTORIQUE[langue].catnat;
  const lus = arretes === "indisponible" ? null : arretes;

  const phraseSansArrete = (): string | null => {
    // Sans période, les arrêtés ne sont pas lus : la fiche n'a rien à rapprocher.
    if (periode === null) return t.horsRayon(RADIUS_WATCH_KM, nomVille(ile, langue));
    if (arretes === "indisponible") return t.indisponible;
    if (arretes === null) return t.pasEncore;
    if (!arretes.iles.includes(ile.slug)) return t.horsBase(nomIle(ile, langue));
    if (arretes.premierEvenement !== null && periode.fin < arretes.premierEvenement) {
      return t.horsPeriode(Number(arretes.premierEvenement.slice(0, 4)));
    }
    return arretes.arretes.length === 0 ? t.aucun : null;
  };
  const phrase = phraseSansArrete();

  const periodeEnMots = (p: PeriodeLocale): string => {
    if (p.debut === p.fin) return t.leJour(formaterJour(p.debut, langue));
    // « du 17 au 19 septembre 2017 » : le mois et l'année ne sont pas répétés quand ils sont communs.
    const debutComplet = formaterJour(p.debut, langue);
    const debut =
      p.debut.slice(0, 7) === p.fin.slice(0, 7)
        ? String(Number(p.debut.slice(8)))
        : p.debut.slice(0, 4) === p.fin.slice(0, 4)
          ? debutComplet.replace(/ \d{4}$/, "")
          : debutComplet;
    return t.duAu(debut, formaterJour(p.fin, langue));
  };

  return (
    <section aria-label={t.titre} className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
      <h2 className="text-xl font-bold">{t.titre}</h2>
      {phrase !== null && <p className="text-base">{phrase}</p>}
      {phrase === null && lus && (
        <>
          <p className="text-base">{periode && t.intro(periodeEnMots(periode))}</p>
          {grouper(lus.arretes).map((groupe) => (
            <div key={`${groupe.jo}-${groupe.signature}`} className="flex flex-col gap-2 border-t border-soft pt-3">
              <h3 className="text-base font-bold">
                {t.arrete(formaterJour(groupe.signature, langue), formaterJour(groupe.jo, langue))}
              </h3>
              <ul className="flex flex-col gap-2 text-base">
                {groupe.types.map(({ type, communes }) => (
                  <li key={type}>
                    <span className="font-bold">{t.types[type]}</span>
                    {t.separateur}
                    {communes.join(", ")}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </>
      )}
      {arretes !== "indisponible" && (
        <div className="flex flex-col text-base">
          <p>{t.assureur(DELAI_DECLARATION_CATNAT_JOURS)}</p>
          <a href={URL_ASSUREUR} className={CLASSE_LIEN}>
            {t.lienAssureur}
          </a>
        </div>
      )}
      {lus && (
        <div className="flex flex-col text-sm text-muted">
          <p>{t.source(formaterJour(lus.millesime, langue))}</p>
          <a href={URL_SOURCE_CATNAT} className={CLASSE_LIEN}>
            {t.lien}
          </a>
        </div>
      )}
    </section>
  );
}
