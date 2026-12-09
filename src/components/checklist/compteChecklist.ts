import {
  ajouterElementChecklist,
  cocherElementChecklist,
  cocherElementPersoChecklist,
  masquerElementChecklist,
  supprimerElementChecklist,
} from "@/app/[langue]/iles/[ile]/checklist/actions";
import { utilisateurCourant } from "@/lib/auth/serveur";
import { lireElementsCoches, lireElementsMasques, lireElementsPerso } from "@/lib/db/checklist";
import { connexionComptes } from "@/lib/db/pool";
import type { CompteChecklist } from "./Checklist";

// État de la checklist de l'utilisateur connecté (US-08), null pour un visiteur ; lu par la page de
// la checklist et par l'écran d'action de l'accueil (US-26). Si la base des comptes ne répond pas,
// la checklist de base reste affichée : elle compte plus que l'enregistrement.
export async function compteChecklist(): Promise<CompteChecklist> {
  try {
    const utilisateur = await utilisateurCourant();
    if (!utilisateur) return null;
    const db = connexionComptes();
    const [coches, masques, perso] = await Promise.all([
      lireElementsCoches(db, utilisateur.id),
      lireElementsMasques(db, utilisateur.id),
      lireElementsPerso(db, utilisateur.id),
    ]);
    return {
      coches,
      masques,
      perso,
      cocher: cocherElementChecklist,
      cocherPerso: cocherElementPersoChecklist,
      masquer: masquerElementChecklist,
      ajouter: ajouterElementChecklist,
      supprimer: supprimerElementChecklist,
    };
  } catch (erreur) {
    console.warn("[checklist] état du compte indisponible", { raison: erreur instanceof Error ? erreur.message : String(erreur) });
    return null;
  }
}
