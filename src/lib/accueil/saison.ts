// US-24 (#197) : la saison cyclonique est-elle en cours ? Bornes de SPEC.md, heure des Antilles (UTC−4).
import { DEBUT_SAISON, FIN_SAISON } from "@/lib/constantes";

const DECALAGE_ANTILLES_MS = 4 * 3600 * 1000;

export function saisonEnCours(maintenant: Date): boolean {
  const antilles = new Date(maintenant.getTime() - DECALAGE_ANTILLES_MS);
  const jourDeLAnnee = (antilles.getUTCMonth() + 1) * 100 + antilles.getUTCDate();
  return jourDeLAnnee >= DEBUT_SAISON.mois * 100 + DEBUT_SAISON.jour && jourDeLAnnee <= FIN_SAISON.mois * 100 + FIN_SAISON.jour;
}
