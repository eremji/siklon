// Mode fixture pour les tests e2e : la page affiche un niveau choisi au lieu du flux Météo-France.
// Il ne s'active qu'avec VIGILANCE_FIXTURES=1, et jamais sur Vercel.
import { NIVEAUX, type Niveau } from "./niveaux";
import type { Phenomene, PhenomeneVigilance } from "./phenomenes";
import type { EtatVigilance } from "./vigilance";

export const COOKIE_FIXTURE = "siklon-fixture-vigilance";
export const MIS_A_JOUR_FIXTURE = "2026-11-09T09:42:00.000Z";

// « ancien » : Météo-France ne répond pas, la page montre le dernier niveau lu, jaune (US-11).
const NOMS_FIXTURES = [...NIVEAUX, "indisponible", "ancien"] as const;
const ECHEC_FIXTURE = "2026-11-09T13:00:00.000Z";
export type NomFixture = (typeof NOMS_FIXTURES)[number];

export function fixtureDemandee(
  env: Record<string, string | undefined>,
  demande: string | undefined,
): NomFixture | null {
  if (env.VIGILANCE_FIXTURES !== "1" || env.VERCEL_ENV) return null;
  return NOMS_FIXTURES.find((nom) => nom === demande) ?? "vert";
}

// US-30 : un phénomène en vigilance depuis la mise à jour, et le vent qui monte d'un cran le lendemain.
const phenomene = (p: Phenomene, niveau: Niveau): PhenomeneVigilance => ({
  phenomene: p,
  niveau,
  chronologie: [{ niveau, debut: MIS_A_JOUR_FIXTURE }],
});
const VENT_ORANGE: PhenomeneVigilance = {
  phenomene: "vent",
  niveau: "orange",
  chronologie: [
    { niveau: "jaune", debut: MIS_A_JOUR_FIXTURE },
    { niveau: "orange", debut: "2026-11-10T10:00:00.000Z" },
  ],
};
const PHENOMENES_FIXTURES: Partial<Record<Niveau, PhenomeneVigilance[]>> = {
  vert: [phenomene("vent", "vert"), phenomene("cyclone", "vert")],
  orange: [VENT_ORANGE, phenomene("vagues-submersion", "jaune"), phenomene("cyclone", "vert")],
  rouge: [phenomene("cyclone", "rouge"), VENT_ORANGE],
};

export function etatFixture(nom: NomFixture): EtatVigilance {
  if (nom === "indisponible") return { etat: "indisponible" };
  if (nom === "ancien") return { etat: "ok", niveau: "jaune", misAJour: MIS_A_JOUR_FIXTURE, echecLe: ECHEC_FIXTURE };
  const phenomenes = PHENOMENES_FIXTURES[nom];
  return { etat: "ok", niveau: nom, misAJour: MIS_A_JOUR_FIXTURE, ...(phenomenes && { phenomenes }) };
}
