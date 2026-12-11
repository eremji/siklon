// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { PointHurdat2, StatutHurdat2, TempeteHurdat2 } from "../hurdat2/parseur";
import { parserBdeck } from "./bdeck";
import { calculerBilan } from "./bilan";

const fixture = (nom: string) => parserBdeck(readFileSync(new URL(`./__fixtures__/${nom}`, import.meta.url), "utf8"))!;
const saison2026 = ["bal042026.dat", "bal092026.dat", "bal102026.dat"].map(fixture);

// Tempête synthétique loin des îles : un point par statut et vent donnés.
function tempete(id: string, nom: string, etapes: [StatutHurdat2, number][]): TempeteHurdat2 {
  const points: PointHurdat2[] = etapes.map(([statut, ventKt], i) => ({
    horodatage: new Date(Date.UTC(2026, 8, 1, 6 * i)),
    identifiant: null,
    statut,
    lat: 35,
    lon: -40,
    ventKt,
    pressionMb: null,
  }));
  return { id, bassin: "AL", numero: Number(id.slice(2, 4)), annee: 2026, nom, points };
}

describe("calculerBilan", () => {
  it("compte les tempêtes nommées, les ouragans et les ouragans majeurs", () => {
    const bilan = calculerBilan(2026, saison2026);
    expect(bilan).toMatchObject({ annee: 2026, tempetesNommees: 3, ouragans: 1, ouragansMajeurs: 1 });
  });

  it("compte une tempête subtropicale comme nommée, pas un ouragan", () => {
    const bilan = calculerBilan(2026, [fixture("bal102026.dat")]);
    expect(bilan).toMatchObject({ tempetesNommees: 1, ouragans: 0, ouragansMajeurs: 0 });
  });

  it("ne compte ni ne liste une dépression jamais nommée", () => {
    const bilan = calculerBilan(2026, [tempete("AL122026", "TWELVE", [["TD", 30], ["TD", 30], ["LO", 25]])]);
    expect(bilan).toMatchObject({ tempetesNommees: 0, systemes: [] });
  });

  it("ne tire l'intensité que des phases tropicales ou subtropicales", () => {
    const bilan = calculerBilan(2026, [tempete("AL132026", "PAULA", [["TS", 50], ["EX", 70]])]);
    expect(bilan).toMatchObject({ tempetesNommees: 1, ouragans: 0 });
    expect(bilan.systemes[0]).toMatchObject({ ventMaxKt: 50, categorie: 0 });
  });

  it("classe un ouragan majeur à partir de 96 nœuds (catégorie 3)", () => {
    const bilan = calculerBilan(2026, [
      tempete("AL142026", "RENE", [["HU", 95]]),
      tempete("AL152026", "SALLY", [["HU", 96]]),
    ]);
    expect(bilan).toMatchObject({ ouragans: 2, ouragansMajeurs: 1 });
  });

  it("liste chaque système, dans l'ordre de formation, avec ses dates et son intensité maximale", () => {
    const { systemes } = calculerBilan(2026, [...saison2026].reverse());
    expect(systemes.map((s) => s.nom)).toEqual(["DOLLY", "ISAIAS", "JOSEPHINE"]);
    expect(systemes[1]).toMatchObject({
      id: "AL092026",
      debut: new Date("2026-10-06T18:00:00Z"),
      fin: new Date("2026-10-11T12:00:00Z"),
      ventMaxKt: 105,
      categorie: 3,
    });
  });

  it("liste les îles du référentiel approchées à moins de RADIUS_IMPACT_KM, dans l'ordre du référentiel", () => {
    const { systemes } = calculerBilan(2026, saison2026);
    expect(systemes[0].iles).toEqual(["saint-martin", "saint-barthelemy", "porto-rico"]);
    expect(systemes[1].iles).toEqual([]);
  });

  it("garde la trajectoire de chaque système et le point de son intensité maximale, pour la carte", () => {
    const etapes: [StatutHurdat2, number][] = [["TS", 40], ["HU", 80], ["EX", 90]];
    const t = tempete("AL162026", "TONY", etapes);
    t.points.forEach((p, i) => Object.assign(p, { lat: 20 + i, lon: -50 - i }));
    const [systeme] = calculerBilan(2026, [t]).systemes;
    expect(systeme.trace).toEqual([
      { lat: 20, lon: -50 },
      { lat: 21, lon: -51 },
      { lat: 22, lon: -52 },
    ]);
    // La phase extratropicale, plus venteuse, ne fixe pas l'intensité : le point retenu est l'ouragan.
    expect(systeme.pointMax).toEqual({ lat: 21, lon: -51 });
  });
});

