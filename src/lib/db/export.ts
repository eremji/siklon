// Export des données personnelles (US-13, droit d'accès et de portabilité), rôle siklon_comptes.
// Tout ce qui est lié au compte, sauf les secrets : ni empreinte du mot de passe, ni jeton, ni code
// à usage unique, ni adresse ou clés d'abonnement push. Chaque colonne est choisie une à une : une
// colonne ajoutée à la base n'entre jamais dans le fichier sans qu'on le décide ici.
// Toute nouvelle table liée à public.utilisateurs doit être ajoutée (vérifié par export.test.ts).
import type { Executeur } from "./historique";

export async function exporterDonnees(db: Executeur, utilisateurId: string, maintenant: Date) {
  const lignes = async <T>(requete: string) => (await db.query(requete, [utilisateurId])).rows as T[];

  const [compte] = await lignes<{ email: string; emailConfirme: boolean; langue: string; creeLe: Date; modifieLe: Date }>(
    `select email, email_verifie as "emailConfirme", langue, cree_le as "creeLe", modifie_le as "modifieLe"
     from public.utilisateurs where id = $1`,
  );
  if (!compte) return null;

  const [preference] = await lignes<{ accord: boolean; modifieLe: Date }>(
    `select email as accord, modifie_le as "modifieLe" from public.preferences_alertes where utilisateur_id = $1`,
  );
  const appareils = await lignes<{ endpoint: string; creeLe: Date }>(
    `select endpoint, cree_le as "creeLe" from public.abonnements_push where utilisateur_id = $1 order by cree_le, endpoint`,
  );

  return {
    source: "Siklon",
    exporteLe: maintenant,
    compte,
    moyensDeConnexion: await lignes(
      `select fournisseur, compte_fournisseur as identifiant, portee as autorisations,
         cree_le as "creeLe", modifie_le as "modifieLe"
       from public.comptes_lies where utilisateur_id = $1 order by cree_le, fournisseur`,
    ),
    sessions: await lignes(
      `select cree_le as "creeLe", modifie_le as "modifieLe", expire_le as "expireLe"
       from public.sessions where utilisateur_id = $1 order by cree_le, id`,
    ),
    // Jetons à usage unique : leur valeur est l'identifiant de l'utilisateur (voir lib/auth/options.ts).
    liensEnAttente: await lignes(
      `select cree_le as "creeLe", expire_le as "expireLe"
       from public.verifications where valeur = $1 order by cree_le, id`,
    ),
    ilesSuivies: await lignes(
      `select ile, cree_le as "creeLe" from public.iles_suivies where utilisateur_id = $1 order by cree_le, ile`,
    ),
    alertesEmail: preference ?? { accord: false, modifieLe: null },
    // L'adresse d'abonnement permet d'écrire à l'appareil : seul le service qui la fournit est donné.
    appareilsAbonnes: appareils.map(({ endpoint, creeLe }) => ({ service: new URL(endpoint).host, creeLe })),
    journalAlertes: await lignes(
      `select cle as alerte, canal, cree_le as "creeLe"
       from public.notifications_envoyees where utilisateur_id = $1 order by cree_le, cle, canal`,
    ),
    checklist: {
      elements: await lignes(
        `select element, coche, masque, modifie_le as "modifieLe"
         from public.checklist_elements where utilisateur_id = $1 order by element`,
      ),
      elementsAjoutes: await lignes(
        `select texte, coche, cree_le as "creeLe", modifie_le as "modifieLe"
         from public.checklist_elements_perso where utilisateur_id = $1 order by cree_le, id`,
      ),
    },
  };
}
