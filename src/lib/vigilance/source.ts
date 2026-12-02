// Branchement Next du flux vigilance : cache partagé entre instances (« use cache: remote »)
// pour rester sous le quota de l'API (60 requêtes par minute). La clé ne quitte pas le serveur.
import "server-only";
import { cacheLife } from "next/cache";
import { INTERVALLE_CONTROLE_VIGILANCE_S } from "@/lib/constantes";
import { derniereLectureEnCache } from "@/lib/db/secoursEnCache";
import type { FichierVigilance } from "@/lib/iles";
import { issue, valeurOuRejet } from "@/lib/issue";
import { telechargerArchive, telechargerControle } from "./client";
import { chargerVigilance, type EtatVigilance, lireBulletins, type Sources } from "./vigilance";

// SPEC.md : le fichier de contrôle est relu chaque minute (US-11).
export const DUREE_CACHE_CONTROLE = {
  stale: INTERVALLE_CONTROLE_VIGILANCE_S,
  revalidate: INTERVALLE_CONTROLE_VIGILANCE_S,
  expire: 5 * INTERVALLE_CONTROLE_VIGILANCE_S,
};

// Un échec est gardé aussi longtemps (#175) : quand Météo-France ne répond plus, les visites passent
// tout de suite au secours au lieu d'attendre DELAI_MAX_MS chacune. Les appelants voient toujours un rejet.
export async function issueControleEnCache() {
  "use cache: remote";
  cacheLife(DUREE_CACHE_CONTROLE);
  return issue(() => telechargerControle(process.env.METEOFRANCE_API_KEY));
}

// Une entrée par checksum : l'archive n'est retéléchargée que quand il change.
// Une lecture réussie est gardée des jours, un échec une minute seulement : le checksum ne change pas
// pendant une panne, un échec gardé des jours bloquerait cette archive jusqu'à son expiration.
export async function issueBulletinsEnCache(checksum: string) {
  "use cache: remote";
  void checksum; // clé de cache uniquement
  const lue = await issue(async () => lireBulletins(await telechargerArchive(process.env.METEOFRANCE_API_KEY)));
  if (lue.ok) cacheLife("days");
  else cacheLife(DUREE_CACHE_CONTROLE);
  return lue;
}

async function controleEnCache() {
  return valeurOuRejet(await issueControleEnCache());
}

async function bulletinsEnCache(checksum: string) {
  return valeurOuRejet(await issueBulletinsEnCache(checksum));
}

export const SOURCES_METEO_FRANCE: Sources = { controle: controleEnCache, bulletins: bulletinsEnCache };

/**
 * Niveau montré par les pages : quand Météo-France ne répond pas, le dernier niveau lu par la
 * vérification de chaque minute, gardé en base (US-11). La vérification lit, elle, en direct.
 */
export function vigilanceAffichee(fichier: FichierVigilance): Promise<EtatVigilance> {
  return chargerVigilance(fichier, SOURCES_METEO_FRANCE, {
    secours: () => derniereLectureEnCache(`vigilance:${fichier}`),
  });
}
