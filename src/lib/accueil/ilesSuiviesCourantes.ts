// Îles suivies par le visiteur, pour l'accueil (US-14). Lit la session : rendu à la requête.
import { cache } from "react";
import { idUtilisateurCourant } from "../auth/serveur";
import { lireIlesSuivies } from "../db/ilesSuivies";
import { connexionComptes } from "../db/pool";
import { type Ile, trouverIle } from "../iles";

/**
 * Îles suivies du compte connecté, dans l'ordre de la liste des îles ; aucune pour un visiteur.
 * Une seule lecture par requête (cache). Si la session ou la base ne répond pas, l'accueil reste
 * celui d'un visiteur : la liste des systèmes et la carte doivent s'afficher pendant un cyclone.
 */
export const ilesSuiviesCourantes = cache(async (): Promise<Ile[]> => {
  try {
    const id = await idUtilisateurCourant();
    if (!id) return [];
    const slugs = await lireIlesSuivies(connexionComptes(), id);
    return slugs.map(trouverIle).filter((ile): ile is Ile => ile !== undefined);
  } catch (erreur) {
    console.error("Îles suivies illisibles, accueil sans résumé :", erreur);
    return [];
  }
});
