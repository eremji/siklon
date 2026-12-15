// US-29 (#202), livraison 3 : ce que la vérification enregistre pour une île, d'après le flux NHC et les
// positions prévues lus en direct, et le dernier événement enregistré de chaque système.
import { describe, expect, it } from "vitest";
import type { EvenementSysteme } from "@/lib/db/evenementsSystemes";
import { trouverIle } from "@/lib/iles";
import type { PositionsPrevues } from "@/lib/nhc/positions";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { evenementsAEcrire, stadeSysteme } from "./evenementsSystemes";

const guadeloupe = trouverIle("guadeloupe")!;

const AVIS_FLUX = { numero: "15", emisLe: "2026-09-10T15:00:00.000Z" };
const AVIS_POSITIONS = { numero: "14", emisLe: "2026-09-10T09:00:00.000Z" };

function kyle(classification: SystemeActif["classification"], ventKt: number): SystemeActif {
  return {
    id: "al112026",
    emplacement: "AT1",
    nom: "Kyle",
    classification,
    ventKt,
    pressionHpa: 980,
    latitude: 15,
    longitude: -55,
    avis: AVIS_FLUX,
  };
}

/** Trajectoire qui passe sur Pointe-à-Pitre, ou loin au nord (30° N). */
function positions(pres: boolean, extra: Partial<PositionsPrevues> = {}): Record<string, PositionsPrevues> {
  const lat = pres ? 16.24 : 30;
  return {
    al112026: {
      avis: AVIS_POSITIONS,
      positions: [
        { echeanceH: 0, valideLe: "2026-09-10T12:00:00.000Z", lat, lon: -55 },
        { echeanceH: 24, valideLe: "2026-09-11T12:00:00.000Z", lat, lon: -61.53 },
      ],
      ...extra,
    },
  };
}

const dernier = (sorte: EvenementSysteme["sorte"], stade: string): EvenementSysteme => ({
  ile: "guadeloupe",
  systemeId: "al112026",
  nom: "Kyle",
  sorte,
  stade,
  avisNumero: "10",
  heure: "2026-09-09T15:00:00.000Z",
});

describe("stadeSysteme", () => {
  it("la classification NHC, et la catégorie Saffir-Simpson pour un ouragan", () => {
    expect(stadeSysteme(kyle("TS", 50))).toBe("TS");
    expect(stadeSysteme(kyle("HU", 90))).toBe("HU2");
    expect(stadeSysteme(kyle("HU", 60))).toBe("HU");
  });
});

describe("evenementsAEcrire", () => {
  it("un système entre dans le rayon : estimation Siklon, à l'heure de l'avis des positions prévues", () => {
    expect(evenementsAEcrire(guadeloupe, [], [kyle("TS", 50)], positions(true))).toEqual([
      { ile: "guadeloupe", systemeId: "al112026", nom: "Kyle", sorte: "entree-rayon", stade: "TS", avisNumero: "14", heure: AVIS_POSITIONS.emisLe },
    ]);
  });

  it("dans le rayon, un nouveau stade est un changement de catégorie, à l'heure de l'avis du flux", () => {
    expect(evenementsAEcrire(guadeloupe, [dernier("entree-rayon", "TS")], [kyle("HU", 70)], positions(true))).toEqual([
      { ile: "guadeloupe", systemeId: "al112026", nom: "Kyle", sorte: "categorie", stade: "HU1", avisNumero: "15", heure: AVIS_FLUX.emisLe },
    ]);
  });

  it("dans le rayon, au même stade : rien", () => {
    expect(evenementsAEcrire(guadeloupe, [dernier("categorie", "HU1")], [kyle("HU", 70)], positions(true))).toEqual([]);
  });

  it("un système qui ne passe plus dans le rayon en sort : estimation Siklon", () => {
    expect(evenementsAEcrire(guadeloupe, [dernier("categorie", "HU1")], [kyle("HU", 70)], positions(false))).toEqual([
      { ile: "guadeloupe", systemeId: "al112026", nom: "Kyle", sorte: "sortie-rayon", stade: "HU1", avisNumero: "14", heure: AVIS_POSITIONS.emisLe },
    ]);
  });

  it("hors du rayon, un changement de catégorie n'est pas compté pour l'île", () => {
    expect(evenementsAEcrire(guadeloupe, [dernier("sortie-rayon", "TS")], [kyle("HU", 70)], positions(false))).toEqual([]);
    expect(evenementsAEcrire(guadeloupe, [], [kyle("HU", 70)], positions(false))).toEqual([]);
  });

  it("revenu dans le rayon après en être sorti : une nouvelle entrée", () => {
    expect(evenementsAEcrire(guadeloupe, [dernier("sortie-rayon", "TS")], [kyle("TS", 50)], positions(true))).toMatchObject([
      { sorte: "entree-rayon" },
    ]);
  });

  it("rien n'est déduit sans positions lues en direct, ni d'un système disparu du flux", () => {
    const enCours = [dernier("entree-rayon", "TS")];
    expect(evenementsAEcrire(guadeloupe, enCours, [kyle("HU", 70)], {})).toEqual([]);
    expect(evenementsAEcrire(guadeloupe, enCours, [kyle("HU", 70)], positions(false, { echecLe: "2026-09-10T16:00:00.000Z" }))).toEqual([]);
    expect(evenementsAEcrire(guadeloupe, [], [kyle("TS", 50)], positions(true, { echecLe: "2026-09-10T16:00:00.000Z" }))).toEqual([]);
    expect(evenementsAEcrire(guadeloupe, enCours, [], positions(false))).toEqual([]);
  });
});
