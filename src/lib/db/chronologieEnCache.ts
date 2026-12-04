// Cache partagé entre instances (« use cache: remote ») de la lecture de l'historique des alertes d'un
// système (US-09) : la vérification ne l'écrit qu'une fois par minute, les fiches le relisent au plus
// une fois par minute et par système. Une lecture qui échoue rejette : rien n'est mis en cache.
import "server-only";
import { cacheLife } from "next/cache";
import { lirePeriodesDuSysteme, type PeriodeAlerte } from "./historiqueAlertes";
import { connexion } from "./pool";
import { DUREE_CACHE_SECOURS } from "./secoursEnCache";

/** Périodes d'alerte du système et heure de leur lecture (ISO), en cache une minute. Pour les pages seulement. */
export async function periodesDuSystemeEnCache(systemeId: string): Promise<{ periodes: PeriodeAlerte[]; luLe: string }> {
  "use cache: remote";
  cacheLife(DUREE_CACHE_SECOURS);
  const periodes = await lirePeriodesDuSysteme(connexion(), systemeId);
  return { periodes, luLe: new Date().toISOString() };
}
