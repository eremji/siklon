// Phénomènes à citer et leur ordre (US-30, DESIGN.md « Phénomènes »), communs à la page de l'île et aux
// e-mails (US-35) : du niveau le plus fort au plus faible ; le gris, phase qui suit le passage, après le
// jaune. À niveau égal, un ordre fixe.
import type { Niveau } from "./niveaux";
import type { Phenomene, PhenomeneVigilance } from "./phenomenes";

const RANG: Record<Niveau, number> = { violet: 5, rouge: 4, orange: 3, jaune: 2, gris: 1, vert: 0 };
const ORDRE: readonly Phenomene[] = ["cyclone", "vent", "pluie-orages", "vagues-submersion"];

export function phenomenesEnVigilance(phenomenes: PhenomeneVigilance[]): PhenomeneVigilance[] {
  return phenomenes
    .filter((p) => RANG[p.niveau] > 0)
    .sort((a, b) => RANG[b.niveau] - RANG[a.niveau] || ORDRE.indexOf(a.phenomene) - ORDRE.indexOf(b.phenomene));
}
