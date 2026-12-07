// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parserBdeck } from "./bdeck";

// Extraits de b-decks réels du NHC (voir __fixtures__/README.md).
const fixture = (nom: string) => readFileSync(new URL(`./__fixtures__/${nom}`, import.meta.url), "utf8");

describe("parserBdeck", () => {
  it("décode l'identifiant, l'année et le dernier nom du système", () => {
    const tempete = parserBdeck(fixture("bal092026.dat"));
    expect(tempete).toMatchObject({ id: "AL092026", bassin: "AL", numero: 9, annee: 2026, nom: "ISAIAS" });
  });

  it("garde un point par heure, en UTC, et convertit positions, vent et pression", () => {
    const tempete = parserBdeck(fixture("bal092026.dat"))!;
    const heures = tempete.points.map((p) => p.horodatage.toISOString());
    expect(new Set(heures).size).toBe(heures.length);
    const point = tempete.points.find((p) => p.horodatage.toISOString() === "2026-10-09T12:00:00.000Z");
    expect(point).toEqual({
      horodatage: new Date("2026-10-09T12:00:00Z"),
      identifiant: null,
      statut: "HU",
      lat: 27,
      lon: -87.6,
      ventKt: 105,
      pressionMb: 959,
    });
  });

  it("écarte les points de perturbation qui précèdent la formation du système", () => {
    const tempete = parserBdeck(fixture("bal092026.dat"))!;
    expect(tempete.points[0]).toMatchObject({ statut: "TD", horodatage: new Date("2026-10-06T18:00:00Z") });
    // Les restes après la dissipation sont gardés, comme dans HURDAT2.
    expect(tempete.points.at(-1)).toMatchObject({ statut: "EX", lat: 37.3 });
  });

  it("garde une phase extratropicale qui précède la formation", () => {
    const tempete = parserBdeck(fixture("bal102026.dat"))!;
    expect(tempete.nom).toBe("JOSEPHINE");
    expect(tempete.points[0]).toMatchObject({ statut: "EX", horodatage: new Date("2026-10-18T18:00:00Z") });
  });

  it("traduit les types ATCF sans équivalent HURDAT2 et ignore les types inconnus", () => {
    const ligne = (heure: string, type: string, vent = 70) =>
      `AL, 12, 20260901${heure},   , BEST,   0, 150N,  600W, ${vent},  980, ${type},  34, NEQ,    0,    0,    0,    0, 1010,  200,  20,   0,   0,   L,   0,    ,   0,   0,      OMAR,`;
    const tempete = parserBdeck([ligne("00", "TS", 50), ligne("06", "TY"), ligne("12", "XX"), ligne("18", "PT", 40)].join("\n"))!;
    expect(tempete.points.map((p) => p.statut)).toEqual(["TS", "HU", "EX"]);
  });

  it("met à null un vent ou une pression absents (0)", () => {
    const tempete = parserBdeck(fixture("bal042026.dat"))!;
    expect(tempete.points.every((p) => p.pressionMb !== 0)).toBe(true);
    const ligne = "AL, 12, 2026090100,   , BEST,   0, 150N,  600W,   0,    0, TD,   0,    ,    0,    0,    0,    0,    0,    0,   0,   0,   0,   L,   0,    ,   0,   0,     TWELVE,";
    expect(parserBdeck(ligne)!.points[0]).toMatchObject({ ventKt: null, pressionMb: null });
  });

  it("refuse un fichier vide, d'un autre bassin, ou dont une ligne est invalide", () => {
    expect(parserBdeck("")).toBeNull();
    expect(parserBdeck(fixture("bal042026.dat").replaceAll("AL, 04", "EP, 04"))).toBeNull();
    expect(parserBdeck(fixture("bal042026.dat").replace("135N", "999N"))).toBeNull();
    expect(parserBdeck(fixture("bal042026.dat").replace("2026082712", "2026023112"))).toBeNull();
    expect(parserBdeck(`${fixture("bal042026.dat")}\nAL, 05, 2026090100, , BEST, 0, 150N, 600W, 30, 1008, TD,`)).toBeNull();
  });

  it("refuse un système qui n'a jamais été une dépression tropicale ou plus", () => {
    const perturbation = fixture("bal092026.dat")
      .split("\n")
      .filter((l) => / (DB|LO), /.test(l))
      .join("\n");
    expect(parserBdeck(perturbation)).toBeNull();
  });
});
