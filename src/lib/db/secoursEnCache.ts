// Cache partagé entre instances (« use cache: remote ») des lectures de secours (#171) : quand une
// source officielle ne répond plus, les pages relisent sa dernière lecture en base au plus une fois
// par minute et par source, quel que soit le nombre de visites.
// Une lecture qui échoue rejette : rien n'est mis en cache et la visite suivante réessaie.
import "server-only";
import { cacheLife } from "next/cache";
import { lireDerniereLecture, type SourceLue } from "./dernieresLectures";
import { connexion } from "./pool";

// La vérification réécrit la base au plus une fois par minute : une minute de retard au plus.
export const DUREE_CACHE_SECOURS = { stale: 60, revalidate: 60, expire: 300 };

/** Dernière lecture réussie de la source (ou `null`), en cache une minute. Pour les pages seulement. */
export async function derniereLectureEnCache(source: SourceLue) {
  "use cache: remote";
  cacheLife(DUREE_CACHE_SECOURS);
  return lireDerniereLecture(connexion(), source);
}
