// US-24 (#197) : île choisie par un visiteur sans compte, mémorisée sur son téléphone par un cookie
// fonctionnel (aucun suivi), lu par le serveur pour afficher le bloc de l'accueil dès le premier rendu.
import { type Ile, trouverIle } from "@/lib/iles";

export const COOKIE_ILE = "siklon-ile";

/** Un an : le choix d'une île ne change pas d'une saison à l'autre. */
export const DUREE_COOKIE_ILE_S = 365 * 24 * 3600;

/** L'île du cookie, si elle existe ; une valeur inconnue (cookie modifié, île retirée) est ignorée. */
export function ileDuCookie(valeur: string | undefined): Ile | undefined {
  return valeur ? trouverIle(valeur) : undefined;
}
