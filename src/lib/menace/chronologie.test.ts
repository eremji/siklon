import { describe, expect, it } from "vitest";
import points from "../nhc/__fixtures__/prevision-at1-points.json";
import { RADIUS_WATCH_KM } from "../constantes";
import { trouverIle } from "../iles";
import { type PositionPrevue, lirePositionsPrevues } from "../nhc/positions";
import { chronologiePassage, etapesPassage } from "./chronologie";

const H = 3_600_000;
const DEBUT = Date.UTC(2026, 8, 10, 12);
const heure = (h: number) => new Date(DEBUT + h * H);

function position(echeanceH: number, lat: number, lon: number): PositionPrevue {
  return { echeanceH, valideLe: heure(echeanceH).toISOString(), lat, lon };
}

// Trajectoire d'ouest en est le long de l'équateur, de -4° à +4° en 48 h ; le point est 1° (111 km)
// au nord de son milieu : entrée sous 300 km vers 9 h, plus près à 24 h, sortie vers 39 h.
const ligne = [position(0, 0, -4), position(48, 0, 4)];
const point = { lat: 1, lon: 0 };
const ecartH = (iso: string | null, attendue: number) => Math.abs(Date.parse(iso!) - DEBUT - attendue * H) / H;

describe("chronologiePassage", () => {
  it("donne l'entrée sous le rayon, le plus proche passage avec sa direction, puis la sortie", () => {
    const chronologie = chronologiePassage(ligne, point)!;

    expect(ecartH(chronologie.entree, 9)).toBeLessThanOrEqual(0.25);
    expect(chronologie.plusPres.heure).toBe(heure(24).toISOString());
    expect(chronologie.plusPres.distanceKm).toBeCloseTo(111.2, 0);
    // Le système passe au sud du point.
    expect(chronologie.plusPres.direction).toBe("sud");
    expect(ecartH(chronologie.sortie, 39)).toBeLessThanOrEqual(0.25);
  });

  it("prend l'heure de l'avis comme entrée quand le système est déjà dans le rayon", () => {
    const chronologie = chronologiePassage([position(0, 0, -1), position(24, 0, 4)], point)!;

    expect(chronologie.entree).toBe(heure(0).toISOString());
  });

  it("n'a pas de sortie quand le système est encore dans le rayon à la fin de la prévision", () => {
    expect(chronologiePassage([position(0, 0, -4), position(24, 0, 0)], point)!.sortie).toBeNull();
  });

  it("n'a ni entrée ni sortie quand le système ne passe jamais dans le rayon", () => {
    const chronologie = chronologiePassage([position(0, 10, -4), position(24, 10, 4)], point)!;

    expect(chronologie.entree).toBeNull();
    expect(chronologie.sortie).toBeNull();
    expect(chronologie.plusPres.distanceKm).toBeGreaterThan(RADIUS_WATCH_KM);
    expect(chronologie.plusPres.direction).toBe("nord");
  });

  it("ne donne rien sans position prévue", () => {
    expect(chronologiePassage([], point)).toBeNull();
  });

  it.each([
    [{ lat: 2, lon: 0 }, "nord"],
    [{ lat: 2, lon: 2 }, "nord-est"],
    [{ lat: 1, lon: 2 }, "est"],
    [{ lat: 0, lon: 2 }, "sud-est"],
    [{ lat: 0, lon: 0 }, "sud"],
    [{ lat: 0, lon: -2 }, "sud-ouest"],
    [{ lat: 1, lon: -2 }, "ouest"],
    [{ lat: 2, lon: -2 }, "nord-ouest"],
  ])("situe le système en %o du point (%s)", (systeme, direction) => {
    expect(chronologiePassage([position(0, systeme.lat, systeme.lon)], point)!.plusPres.direction).toBe(direction);
  });

  it("place Kyle au nord de Pointe-à-Pitre, à environ 180 km, dans la nuit de jeudi à vendredi (vers 3 h 15, heure des Antilles)", () => {
    const kyle = lirePositionsPrevues(points, "AT1")!;
    const guadeloupe = trouverIle("guadeloupe")!;

    const { plusPres } = chronologiePassage(kyle.positions, guadeloupe.pointReference)!;

    expect(plusPres.direction).toBe("nord");
    expect(Math.round(plusPres.distanceKm / 10) * 10).toBe(180);
    expect(plusPres.heure).toBe("2026-09-11T07:15:00.000Z");
  });
});

describe("etapesPassage", () => {
  const chronologie = chronologiePassage(ligne, point)!;

  it("avant l'entrée dans le rayon : approche, plus près, éloignement", () => {
    expect(etapesPassage(chronologie, ligne, point, heure(2)).map(({ type }) => type)).toEqual([
      "approche",
      "plusPres",
      "eloignement",
    ]);
  });

  it("dans le rayon, avant le plus près : maintenant, avec la distance du moment, puis plus près et éloignement", () => {
    const etapes = etapesPassage(chronologie, ligne, point, heure(12));

    expect(etapes.map(({ type }) => type)).toEqual(["maintenant", "plusPres", "eloignement"]);
    // À 12 h, le système est à -2° de longitude : environ 249 km du point.
    expect(etapes[0]).toMatchObject({ type: "maintenant" });
    expect(etapes[0]!.type === "maintenant" && etapes[0].distanceKm).toBeCloseTo(248.7, 0);
  });

  it("après le plus près, encore dans le rayon : maintenant, puis éloignement", () => {
    expect(etapesPassage(chronologie, ligne, point, heure(30)).map(({ type }) => type)).toEqual([
      "maintenant",
      "eloignement",
    ]);
  });

  it("après la sortie du rayon : le système s'éloigne", () => {
    expect(etapesPassage(chronologie, ligne, point, heure(45))).toEqual([{ type: "eloigne" }]);
  });

  it("sans sortie connue : maintenant puis plus près, sans éloignement", () => {
    const trajectoire = [position(0, 0, -4), position(24, 0, 0)];
    const sansSortie = chronologiePassage(trajectoire, point)!;

    expect(etapesPassage(sansSortie, trajectoire, point, heure(12)).map(({ type }) => type)).toEqual([
      "maintenant",
      "plusPres",
    ]);
  });

  it("système qui ne passe jamais dans le rayon : seulement le plus près", () => {
    const loin = [position(0, 10, -4), position(24, 10, 4)];

    expect(etapesPassage(chronologiePassage(loin, point)!, loin, point, heure(2)).map(({ type }) => type)).toEqual([
      "plusPres",
    ]);
  });
});
