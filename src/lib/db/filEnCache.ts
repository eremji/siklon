// Cache partagé entre instances (« use cache: remote ») de la lecture de l'historique des alertes de
// quelques îles (US-29, fil des changements) : la vérification ne l'écrit qu'une fois par minute.
// Une lecture qui échoue rejette : rien n'est mis en cache.
import "server-only";
import { cacheLife } from "next/cache";
import { lirePeriodesDesIles, type PeriodeAlerte } from "./historiqueAlertes";
import { connexion } from "./pool";
import { DUREE_CACHE_SECOURS } from "./secoursEnCache";

/** Périodes d'alerte des îles données (identifiants triés, pour partager le cache), en cache une minute. */
export async function periodesDesIlesEnCache(iles: string[]): Promise<PeriodeAlerte[]> {
  "use cache: remote";
  cacheLife(DUREE_CACHE_SECOURS);
  return lirePeriodesDesIles(connexion(), iles);
}
