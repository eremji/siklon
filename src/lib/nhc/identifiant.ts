// Identifiant NHC d'un système de l'Atlantique, par exemple « al112026 » : celui des adresses
// /systemes/<id> (US-02) et de l'historique des alertes (US-09).
const ID_SYSTEME = /^al\d{6}$/;

export function estIdSysteme(id: string): boolean {
  return ID_SYSTEME.test(id);
}
