// US-26 (#199) : l'accueil devient un écran d'action quand l'île la plus grave est en vigilance rouge
// ou violette. Une île suivie par le NHC y passe sous avertissement, comme sa checklist passe à la
// liste rouge (choix validé le 2026-11-20, lib/checklist/etapes.ts).
import { CHECKLISTS, type ElementChecklist } from "@/lib/checklist/contenu";
import { etapeChecklist } from "@/lib/checklist/etapes";
import type { Langue } from "@/lib/langues";
import { niveauNhc, niveauVigilance } from "@/lib/notifications/evenements";
import type { AlerteIle } from "@/lib/partage/ile";
import type { Niveau } from "@/lib/vigilance/niveaux";

export type EtapeAction = Extract<Niveau, "rouge" | "violet">;

/** Nombre de gestes à cocher directement sur l'accueil. */
export const GESTES_ACCUEIL = 3;

const GRAVITE: Record<EtapeAction, number> = { rouge: 1, violet: 2 };

function etapeIle(alerte: AlerteIle): Niveau | null {
  const observation = alerte.source === "meteo-france" ? niveauVigilance(alerte.etat) : niveauNhc(alerte.etat);
  return observation && etapeChecklist(observation.niveau);
}

const enAction = (etape: Niveau | null): etape is EtapeAction => etape === "rouge" || etape === "violet";

/** L'île à mettre en écran d'action (la plus grave, puis la première de la liste), ou null. */
export function ileEnAction(alertes: AlerteIle[]): { rang: number; etape: EtapeAction } | null {
  let retenue: { rang: number; etape: EtapeAction } | null = null;
  for (const [rang, alerte] of alertes.entries()) {
    const etape = etapeIle(alerte);
    if (enAction(etape) && (!retenue || GRAVITE[etape] > GRAVITE[retenue.etape])) retenue = { rang, etape };
  }
  return retenue;
}

/** Les premiers gestes de la liste du niveau, sans ceux que l'utilisateur a masqués, et leur nombre. */
export function gestesEcranAction(etape: EtapeAction, langue: Langue, masques: string[]): { premiers: ElementChecklist[]; total: number } {
  const visibles = CHECKLISTS[langue][etape].sections
    .flatMap(({ elements }) => elements)
    .filter(({ id }) => !masques.includes(id));
  return { premiers: visibles.slice(0, GESTES_ACCUEIL), total: visibles.length };
}
