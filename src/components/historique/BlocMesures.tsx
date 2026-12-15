import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { formaterJourHeure } from "@/lib/dates";
import type { MesuresLues } from "@/lib/db/mesures";
import { formaterDate, formaterVent } from "@/lib/historique/formatage";
import { type Ile, nomVille } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { GRANDEURS, type MesureIle } from "@/lib/mesures/maxima";
import { nomStation, STATIONS_MESURES } from "@/lib/mesures/stations";
import { HISTORIQUE } from "@/lib/textes/historique";

const URL_SOURCE = "https://www.data.gouv.fr/datasets/donnees-climatologiques-de-base-horaires";

const NOEUDS_PAR_MS = 3.6 / 1.852;

const FORMATS_PRESSION: Record<Langue, Intl.NumberFormat> = {
  fr: new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }),
  en: new Intl.NumberFormat("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1, useGrouping: false }),
};

const formaterMesure = ({ grandeur, valeur }: MesureIle, langue: Langue) =>
  grandeur === "pression" ? `${FORMATS_PRESSION[langue].format(valeur)} hPa` : formaterVent(valeur * NOEUDS_PAR_MS, langue);

/**
 * Bloc « Mesuré sur l'île » (US-19) : ce que les stations de Météo-France ont relevé pendant le cyclone.
 * Sans mesure, une phrase dit pourquoi ; rien n'est jamais estimé.
 * `ventAuPlusPresKt` : vent autour du centre au plus près de l'île (NHC), comparé à la rafale mesurée.
 * `mesures` : null si aucun import n'a encore eu lieu.
 */
export function BlocMesures({
  langue,
  ile,
  annee,
  ventAuPlusPresKt,
  mesures,
}: {
  langue: Langue;
  ile: Ile;
  annee: number;
  ventAuPlusPresKt: number | null;
  mesures: MesuresLues | null | "indisponible";
}) {
  const t = HISTORIQUE[langue].mesures;

  const phraseSansMesure = (): string | null => {
    if (!(ile.slug in STATIONS_MESURES)) return t.sansStation;
    if (mesures === "indisponible") return t.indisponible;
    if (mesures === null) return t.pasEncore;
    if (mesures.mesures.length > 0) return null;
    const couverte = annee >= mesures.premiereAnnee && annee <= mesures.derniereAnnee;
    return couverte ? t.sansReleve : t.horsPeriode(mesures.premiereAnnee, mesures.derniereAnnee);
  };
  const phrase = phraseSansMesure();
  const lues = mesures === "indisponible" ? null : mesures;
  const rafale = lues?.mesures.find((m) => m.grandeur === "rafale");

  return (
    <section aria-label={t.titre} className="flex flex-col gap-3">
      <h2 className="text-[22px] font-bold tracking-[-0.02em]">{t.titre}</h2>
      {phrase !== null && <p className="text-base">{phrase}</p>}
      {phrase === null && lues && (
        <>
          <p className="text-base text-muted">{t.intro(RADIUS_WATCH_KM, nomVille(ile, langue))}</p>
          <dl className="flex flex-col border-b border-soft text-base">
            {GRANDEURS.map((grandeur) => {
              const mesure = lues.mesures.find((m) => m.grandeur === grandeur);
              return (
                <div key={grandeur} className="flex flex-col gap-1 border-t border-soft py-3">
                  <dt className="text-muted">{t.grandeurs[grandeur]}</dt>
                  {mesure ? (
                    <dd className="flex flex-col gap-1">
                      <span className="text-xl font-bold tabular-nums">{formaterMesure(mesure, langue)}</span>
                      <span>
                        {t.stationEtHeure(
                          nomStation(mesure.poste),
                          formaterJourHeure(mesure.horodatage, ile.fuseau, langue),
                          mesure.heureExacte,
                        )}
                      </span>
                      {mesure.nbReleves < mesure.nbHeures && (
                        <span>
                          {t.incomplet(mesure.nbReleves, mesure.nbHeures)}
                          {t.aPuEtre[grandeur]}
                        </span>
                      )}
                    </dd>
                  ) : (
                    <dd>{t.nonMesure[grandeur]}</dd>
                  )}
                </div>
              );
            })}
          </dl>
          {rafale && ventAuPlusPresKt !== null && (
            <p className="text-base">
              {t.comparaison(formaterVent(ventAuPlusPresKt, langue), formaterMesure(rafale, langue))}
              {rafale.valeur * NOEUDS_PAR_MS > ventAuPlusPresKt && ` ${t.rafalePlusForte}`}
            </p>
          )}
        </>
      )}
      {lues && ile.slug in STATIONS_MESURES && (
        <div className="flex flex-col text-sm text-muted">
          <p>{t.source(formaterDate(lues.importeLe, ile.fuseau, langue))}</p>
          <a href={URL_SOURCE} className="inline-flex min-h-11 items-center text-accent underline underline-offset-4">
            {t.lien}
          </a>
        </div>
      )}
    </section>
  );
}
