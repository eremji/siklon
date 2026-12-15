// Cache partagé entre instances (« use cache: remote ») de la lecture du fil des changements de quelques
// îles (US-29) : historique des alertes et événements des systèmes, que la vérification n'écrit qu'une
// fois par minute. Une lecture qui échoue rejette : rien n'est mis en cache.
import "server-only";
import { cacheLife } from "next/cache";
import { type Changement, changementsDuFil } from "../fil/changements";
import { lireEvenementsDesIles } from "./evenementsSystemes";
import { lirePeriodesDesIles } from "./historiqueAlertes";
import { connexion } from "./pool";
import { DUREE_CACHE_SECOURS } from "./secoursEnCache";

/** Le fil des îles données (identifiants triés, pour partager le cache), du plus récent au plus ancien, en cache une minute. */
export async function filDesIlesEnCache(iles: string[]): Promise<Changement[]> {
  "use cache: remote";
  cacheLife(DUREE_CACHE_SECOURS);
  const db = connexion();
  const [periodes, evenements] = await Promise.all([lirePeriodesDesIles(db, iles), lireEvenementsDesIles(db, iles)]);
  return changementsDuFil(periodes, evenements);
}
