// Heures du flux CDPV85 : ISO 8601 à la seconde, en UTC (« 2026-11-09T09:42:00Z »).
const HEURE_UTC = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

/** L'heure en ISO 8601 complet, ou une erreur qui nomme le champ. */
export function lireHeureUtc(valeur: unknown, champ: string): string {
  if (typeof valeur !== "string" || !HEURE_UTC.test(valeur)) throw new Error(`bulletin : ${champ} invalide`);
  const date = new Date(valeur);
  // L'aller-retour écarte les dates impossibles que Date corrigerait en silence.
  if (Number.isNaN(date.getTime()) || date.toISOString() !== valeur.replace("Z", ".000Z")) {
    throw new Error(`bulletin : ${champ} invalide`);
  }
  return date.toISOString();
}
