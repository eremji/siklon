// Rapprochement d'un arrêté de catastrophe naturelle et du passage d'un cyclone (US-20) : l'événement reconnu
// doit avoir au moins un jour (local) en commun avec la période où le centre était à moins de `RADIUS_WATCH_KM`.
import { PERIODE_BILAN_CATNAT_ANS, RADIUS_WATCH_KM } from "../constantes";
import type { TempeteHurdat2 } from "../hurdat2/parseur";
import { intervallesDansRayon } from "../hurdat2/passages";
import { ILES } from "../iles";

/** Période en jours civils, AAAA-MM-JJ, bornes incluses. */
export interface PeriodeLocale {
  debut: string;
  fin: string;
}

/** Jour civil (AAAA-MM-JJ) d'un instant dans le fuseau donné. */
export function jourLocal(date: Date, fuseau: string): string {
  // Le format suédois (sv-SE) écrit les dates en AAAA-MM-JJ.
  return new Intl.DateTimeFormat("sv-SE", { timeZone: fuseau, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    date,
  );
}

/** Du premier au dernier jour local des périodes données, ou null s'il n'y en a aucune. */
export function periodeLocale(intervalles: readonly { debut: Date; fin: Date }[], fuseau: string): PeriodeLocale | null {
  if (intervalles.length === 0) return null;
  return { debut: jourLocal(intervalles[0].debut, fuseau), fin: jourLocal(intervalles[intervalles.length - 1].fin, fuseau) };
}

/**
 * Premier jour (AAAA-MM-JJ) de la période du bilan : le jour local de l'île, `PERIODE_BILAN_CATNAT_ANS` ans plus tôt.
 * 20 ans font un multiple de 4 : un 29 février retombe sur un 29 février (jusqu'en 2100).
 */
export function debutBilan(maintenant: Date, fuseau: string): string {
  const jour = jourLocal(maintenant, fuseau);
  return `${Number(jour.slice(0, 4)) - PERIODE_BILAN_CATNAT_ANS}${jour.slice(4)}`;
}

export const recoupe = (arrete: { dateDebut: string; dateFin: string }, periode: PeriodeLocale): boolean =>
  arrete.dateDebut <= periode.fin && arrete.dateFin >= periode.debut;

/** Arrêté rapproché d'un cyclone pour une île (table `catnat_cyclones`). */
export interface LienCatnat {
  ileSlug: string;
  tempeteId: string;
  idGaspar: string;
}

/**
 * Arrêtés liés à chaque cyclone, île par île : ceux de l'île dont l'événement recoupe le passage du cyclone.
 * Un arrêté couvre souvent plusieurs communes : un seul lien par arrêté, île et cyclone.
 */
export function liensCyclones(
  tempetes: readonly Pick<TempeteHurdat2, "id" | "points">[],
  arretes: readonly { idGaspar: string; ileSlug: string; dateDebut: string; dateFin: string }[],
): LienCatnat[] {
  const liens = new Map<string, LienCatnat>();
  for (const ile of ILES) {
    const arretesIle = arretes.filter((a) => a.ileSlug === ile.slug);
    if (arretesIle.length === 0) continue;
    for (const tempete of tempetes) {
      const periode = periodeLocale(intervallesDansRayon(tempete, ile, RADIUS_WATCH_KM), ile.fuseau);
      if (!periode) continue;
      for (const a of arretesIle) {
        if (!recoupe(a, periode)) continue;
        liens.set(`${ile.slug} ${tempete.id} ${a.idGaspar}`, { ileSlug: ile.slug, tempeteId: tempete.id, idGaspar: a.idGaspar });
      }
    }
  }
  return [...liens.values()];
}
