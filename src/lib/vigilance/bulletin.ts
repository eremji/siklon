// Bulletin de vigilance CDPV85 (JSON) : niveau de l'île entière, ses phénomènes (US-30) et l'heure de mise à jour.
import type { FichierVigilance } from "@/lib/iles";
import { lireHeureUtc } from "./heureUtc";
import { type Niveau, niveauDepuisCode } from "./niveaux";
import { type PhenomeneVigilance, lirePhenomenes } from "./phenomenes";

/** Domaine de l'île entière dans chaque bulletin ; les autres domaines sont des zones de l'île. */
export const DOMAINES: Record<FichierVigilance, string> = {
  CDPV85TFFR: "VIGI971",
  CDPV85TFFF: "VIGI972",
  CDPV85TFFJ: "VIGI978-977",
};

export interface Bulletin {
  niveau: Niveau;
  /** Heure de mise à jour Météo-France, ISO 8601 UTC. */
  misAJour: string;
  /** Phénomènes du domaine de l'île entière, de tout niveau ; vide s'ils sont illisibles. */
  phenomenes: PhenomeneVigilance[];
}

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === "object" && valeur !== null && !Array.isArray(valeur);
}

export function lireBulletin(texte: string, fichier: FichierVigilance): Bulletin {
  const bulletin: unknown = JSON.parse(texte);
  if (!estObjet(bulletin) || bulletin.warning_type !== "vigilance") throw new Error("bulletin : type inattendu");
  const misAJour = lireHeureUtc(bulletin.update_time, "update_time");

  const zones = estObjet(bulletin.timelaps) ? bulletin.timelaps.domain_ids : undefined;
  if (!Array.isArray(zones)) throw new Error("bulletin : domain_ids invalide");
  const domaines = zones.filter((zone) => estObjet(zone) && zone.domain_id === DOMAINES[fichier]);
  if (domaines.length !== 1) throw new Error(`bulletin : ${domaines.length} domaine(s) ${DOMAINES[fichier]}`);

  const niveau = niveauDepuisCode(domaines[0].max_color_id);
  if (!niveau) throw new Error("bulletin : max_color_id inconnu");
  return { niveau, misAJour, phenomenes: lirePhenomenes(domaines[0].phenomenon_items) };
}
