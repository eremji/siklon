// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { TempeteHistorique } from "../db/historique";
import type { PointHurdat2 } from "../hurdat2/parseur";
import { calculateurMesures } from "./maxima";
import type { Observation, ReleveHoraire } from "./parseur";

const H = 3_600_000;
const T0 = Date.UTC(2017, 8, 6, 0);
const RAIZET = "97101015";
const DESIRADE = "97110002";

const pt = (heures: number, lon: number): PointHurdat2 => ({
  horodatage: new Date(T0 + heures * H),
  identifiant: null,
  statut: "HU",
  lat: 16.24,
  lon,
  ventKt: 100,
  pressionMb: null,
});
/** Traverse la Guadeloupe d'est en ouest, 1° de longitude (107 km) par heure : dans les 300 km de 3 h 12 à 8 h 48. */
const tempete: TempeteHistorique = { id: "AL112017", nom: "TEST", annee: 2017, points: [pt(0, -55.53), pt(12, -67.53)] };

const obs = (heures: number, valeur: number): Observation => ({ valeur, horodatage: new Date(T0 + heures * H), heureExacte: true });
const releve = (poste: string, heures: number, v: { rafale?: number; vent?: number; pression?: number }): ReleveHoraire => ({
  poste,
  horodatage: new Date(T0 + heures * H),
  rafale: v.rafale === undefined ? null : obs(heures, v.rafale),
  vent: v.vent === undefined ? null : obs(heures, v.vent),
  pression: v.pression === undefined ? null : obs(heures, v.pression),
});
const calculer = (...releves: ReleveHoraire[]) => {
  const calcul = calculateurMesures([tempete]);
  for (const r of releves) calcul.ajouter(r);
  return calcul.resultat();
};

describe("calculateurMesures", () => {
  it("retient la rafale et le vent les plus forts et la pression la plus basse, chacun avec sa station", () => {
    const mesures = calculer(
      releve(RAIZET, 5, { rafale: 30, vent: 20, pression: 990 }),
      releve(RAIZET, 6, { rafale: 45, vent: 19, pression: 985 }),
      releve(DESIRADE, 6, { rafale: 40, vent: 25, pression: 995 }),
    );
    expect(mesures).toHaveLength(3);
    expect(mesures).toContainEqual(
      expect.objectContaining({ ileSlug: "guadeloupe", tempeteId: "AL112017", grandeur: "rafale", valeur: 45, poste: RAIZET, horodatage: new Date(T0 + 6 * H) }),
    );
    expect(mesures).toContainEqual(expect.objectContaining({ grandeur: "vent", valeur: 25, poste: DESIRADE }));
    expect(mesures).toContainEqual(expect.objectContaining({ grandeur: "pression", valeur: 985, poste: RAIZET }));
  });

  it("ignore les relevés pris quand le centre est à plus de RADIUS_WATCH_KM", () => {
    expect(calculer(releve(RAIZET, 3, { rafale: 60 }), releve(RAIZET, 9, { rafale: 60 }))).toEqual([]);
  });

  it("compte les relevés de la station retenue, pour signaler une station en panne", () => {
    const [mesure] = calculer(
      releve(RAIZET, 4, { rafale: 30 }),
      releve(RAIZET, 5, { rafale: 50 }),
      releve(RAIZET, 6, {}),
      releve(DESIRADE, 4, { rafale: 20 }),
    );
    // Heures rondes dans le rayon : 4, 5, 6, 7 et 8 h.
    expect(mesure).toMatchObject({ valeur: 50, nbReleves: 2, nbHeures: 5 });
  });

  it("ne renvoie rien sans relevé, ni pour une grandeur jamais mesurée", () => {
    expect(calculer()).toEqual([]);
    expect(calculer(releve(RAIZET, 5, { pression: 990 })).map((m) => m.grandeur)).toEqual(["pression"]);
  });

  it("n'attribue pas à une île les stations d'une autre", () => {
    expect(calculer(releve("97213004", 6, { rafale: 45 })).map((m) => m.ileSlug)).not.toContain("guadeloupe");
  });
});
