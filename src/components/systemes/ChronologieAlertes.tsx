import { COULEURS_NHC, libelles } from "@/components/vigilance/AlertesNhc";
import { COULEURS_VIGILANCE } from "@/components/vigilance/BandeauVigilance";
import { type ChronologieIle, formaterDuree, type PeriodeChronologie } from "@/lib/chronologieAlertes";
import { nomIle } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { formaterHeureAntilles, libelleHeureAntilles } from "@/lib/nhc/fraicheur";
import { estCode } from "@/lib/nhc/watches";
import { CHRONOLOGIE } from "@/lib/textes/chronologie";
import { estNiveau, infoNiveau } from "@/lib/vigilance/niveaux";

// Niveau écrit dans sa couleur de vigilance (DESIGN.md) : la couleur ne porte jamais seule l'information.
function Niveau({ periode, langue }: { periode: PeriodeChronologie; langue: Langue }) {
  const { niveau } = periode;
  const affichage =
    periode.source === "meteo-france" && estNiveau(niveau)
      ? { couleur: COULEURS_VIGILANCE[niveau], libelle: infoNiveau(niveau, langue).libelle }
      : periode.source === "nhc" && estCode(niveau)
        ? { couleur: COULEURS_NHC[niveau], libelle: libelles(niveau, langue).complet }
        : null;
  if (!affichage) return null;
  return (
    <p data-niveau={niveau} className={`self-start rounded-full px-3 py-1 text-base font-bold ${affichage.couleur}`}>
      {affichage.libelle}
    </p>
  );
}

function Periode({ periode, langue }: { periode: PeriodeChronologie; langue: Langue }) {
  const textes = CHRONOLOGIE[langue];
  const debut = formaterHeureAntilles(periode.debut, langue);
  const duree = formaterDuree(periode.dureeMs, langue);
  return (
    <li className="flex flex-col gap-1">
      <Niveau periode={periode} langue={langue} />
      <p className="text-base">
        {periode.fin === null ? textes.enCours(debut) : textes.close(debut, formaterHeureAntilles(periode.fin, langue))}
      </p>
      <p className="text-base">{periode.fin === null ? textes.dureeEnCours(duree) : textes.duree(duree)}</p>
      <p className="text-sm text-muted">{textes.sources[periode.source]}</p>
    </li>
  );
}

/**
 * Chronologie des alertes d'un système, île par île (US-09). `chronologie` vaut null quand
 * l'historique n'a pas pu être lu ; `luLe` est l'heure de cette lecture.
 */
export function ChronologieAlertes({
  langue,
  chronologie,
  luLe,
}: {
  langue: Langue;
  chronologie: ChronologieIle[] | null;
  luLe: string;
}) {
  const textes = CHRONOLOGIE[langue];
  return (
    <section aria-labelledby="titre-chronologie" className="flex flex-col gap-2">
      <h2 id="titre-chronologie" className="text-xl font-bold">
        {textes.titre}
      </h2>
      <p className="text-base">{textes.couverture}</p>
      {chronologie === null ? (
        <p className="rounded-2xl bg-surface p-4 text-base">{textes.indisponible}</p>
      ) : chronologie.length === 0 ? (
        <p className="rounded-2xl bg-surface p-4 text-base">{textes.aucune}</p>
      ) : (
        chronologie.map(({ ile, periodes }) => (
          <div key={ile.slug} className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
            <h3 id={`chronologie-${ile.slug}`} className="text-lg font-bold">
              {nomIle(ile, langue)}
            </h3>
            <ol aria-labelledby={`chronologie-${ile.slug}`} className="flex flex-col gap-4">
              {periodes.map((periode) => (
                <Periode key={`${periode.source} ${periode.niveau} ${periode.debut}`} periode={periode} langue={langue} />
              ))}
            </ol>
          </div>
        ))
      )}
      {chronologie !== null && (
        <p className="text-sm text-muted">{textes.heures(formaterHeureAntilles(luLe, langue), libelleHeureAntilles(langue))}</p>
      )}
    </section>
  );
}
