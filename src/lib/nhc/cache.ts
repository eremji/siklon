// Cache partagé entre instances (« use cache: remote ») des flux NHC et NOAA : quel que soit
// le nombre de visites, le NHC est lu au plus une fois par minute, et chaque prévision,
// couche de positions prévues ou de watches/warnings aussi.
// Un échec est gardé aussi longtemps (#173) : quand le NHC ne répond plus, les visites passent
// tout de suite au secours au lieu d'attendre DELAI_MAX_MS chacune. Les appelants voient toujours un rejet.
import "server-only";
import { cacheLife } from "next/cache";
import { issue, valeurOuRejet } from "@/lib/issue";
import { lireFlux } from "./client";
import { lirePositions } from "./positions";
import { lirePrevision } from "./previsions";
import { lireWatches } from "./watches";

// Les avis NHC paraissent toutes les 3 à 6 heures : une minute de retard au plus.
export const DUREE_CACHE_NHC = { stale: 60, revalidate: 60, expire: 300 };

export async function issueFluxEnCache() {
  "use cache: remote";
  cacheLife(DUREE_CACHE_NHC);
  return issue(() => lireFlux());
}

export async function issuePrevisionEnCache(emplacement: string) {
  "use cache: remote";
  cacheLife(DUREE_CACHE_NHC);
  return issue(() => lirePrevision(emplacement));
}

export async function issueWatchesEnCache(emplacement: string) {
  "use cache: remote";
  cacheLife(DUREE_CACHE_NHC);
  return issue(() => lireWatches(emplacement));
}

export async function issuePositionsEnCache(emplacement: string) {
  "use cache: remote";
  cacheLife(DUREE_CACHE_NHC);
  return issue(() => lirePositions(emplacement));
}

export async function fluxEnCache() {
  return valeurOuRejet(await issueFluxEnCache());
}

export async function previsionEnCache(emplacement: string) {
  return valeurOuRejet(await issuePrevisionEnCache(emplacement));
}

export async function watchesEnCache(emplacement: string) {
  return valeurOuRejet(await issueWatchesEnCache(emplacement));
}

export async function positionsEnCache(emplacement: string) {
  return valeurOuRejet(await issuePositionsEnCache(emplacement));
}
