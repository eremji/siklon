// Rapprochement d'un arrêté de catastrophe naturelle et du passage d'un cyclone (US-20) : l'événement reconnu
// doit avoir au moins un jour (local) en commun avec la période où le centre était à moins de `RADIUS_WATCH_KM`.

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

export const recoupe = (arrete: { dateDebut: string; dateFin: string }, periode: PeriodeLocale): boolean =>
  arrete.dateDebut <= periode.fin && arrete.dateFin >= periode.debut;
