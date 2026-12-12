// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { emprise, pointsAMontrer } from "./emprise";
import { HAUTEUR_SVG, LARGEUR_SVG, cadreSvg } from "./simplifiee";
import { ILES } from "@/lib/iles";
import { cadrageIle } from "./surveillance";
import { terresAutourDesIles, terresCarteSimplifiee } from "./terres";

vi.mock("server-only", () => ({}));

const systeme = (longitude: number, latitude: number): SystemeActif => ({
  id: `al${longitude}`,
  emplacement: "AT1",
  nom: "Kyle",
  classification: "HU",
  ventKt: 120,
  pressionHpa: 948,
  latitude,
  longitude,
  avis: { numero: "14", emisLe: "2026-09-10T15:00:00.000Z" },
});

type Point = [number, number];

// Relit le chemin produit (« M x y l dx dy dx dy … z », répété) en polygones de points absolus.
function polygones(d: string): Point[][] {
  return [...d.matchAll(/M(-?\d+) (-?\d+)l([^z]*)z/g)].map(([, x, y, suite]) => {
    const nombres = suite.trim().split(/\s+/).map(Number);
    const points: Point[] = [[Number(x), Number(y)]];
    for (let i = 0; i < nombres.length; i += 2) {
      const [px, py] = points.at(-1)!;
      points.push([px + nombres[i], py + nombres[i + 1]]);
    }
    return points;
  });
}

// Un point est dans un polygone si une demi-droite vers la droite en coupe le bord un nombre impair de fois.
function dans([x, y]: Point, polygone: Point[]) {
  let dedans = false;
  polygone.forEach(([x1, y1], i) => {
    const [x2, y2] = polygone[(i + polygone.length - 1) % polygone.length];
    if (y1 > y !== y2 > y && x < x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)) dedans = !dedans;
  });
  return dedans;
}

// Centres des terres, loin des côtes : la simplification ne peut pas les faire sortir.
const CENTRES = { Cuba: [-79, 21.8], Jamaïque: [-77.3, 18.15], Hispaniola: [-71, 19], Martinique: [-61.02, 14.65] } as const;
// Ce qui part dans la page pour la carte de secours, à charger aussi en 3G (US-14).
const POIDS_MAX = 8_000;

const CAS = [
  { cas: "les Antilles seules", systemes: [systeme(-58.2, 16.8)], terres: ["Cuba", "Jamaïque", "Hispaniola", "Martinique"] },
  // Plus petites, la Martinique et la Guadeloupe n'y sont plus qu'un point de quelques unités.
  { cas: "l'emprise élargie à un système lointain", systemes: [systeme(-58.2, 16.8), systeme(-30, 35)], terres: ["Cuba", "Jamaïque", "Hispaniola"] },
] as const;

describe("terresCarteSimplifiee (US-23)", () => {
  for (const { cas, systemes, terres: visibles } of CAS) {
    describe(cas, () => {
      const { projeter } = cadreSvg(emprise(pointsAMontrer([...systemes], [])));
      const terres = terresCarteSimplifiee([...systemes], []);
      const dessin = polygones(terres);

      it("dessine les îles des Antilles", () => {
        for (const nom of visibles) {
          const { x, y } = projeter(CENTRES[nom][0], CENTRES[nom][1]);
          expect(dessin.some((polygone) => dans([x, y], polygone)), nom).toBe(true);
        }
      });

      it("ne garde que les tracés de la zone visible du dessin", () => {
        for (const [x, y] of dessin.flat()) {
          expect(x).toBeGreaterThanOrEqual(-1);
          expect(x).toBeLessThanOrEqual(LARGEUR_SVG + 1);
          expect(y).toBeGreaterThanOrEqual(-1);
          expect(y).toBeLessThanOrEqual(HAUTEUR_SVG + 1);
        }
      });

      it(`pèse moins de ${POIDS_MAX / 1000} ko dans la page`, () => {
        expect(new TextEncoder().encode(JSON.stringify(terres)).length).toBeLessThan(POIDS_MAX);
      });
    });
  }

  // Une côte en triangle, à 61° O et 16° N.
  const cote = [[[-61, 16], [-60, 16], [-60, 17]]] as [number, number][][];

  for (const { cas, systemes } of CAS) {
    it(`projette les côtes comme les systèmes : un système posé sur une côte y reste (${cas})`, () => {
      const surLaCote = [systeme(-61, 16), ...systemes];
      const { x, y } = cadreSvg(emprise(pointsAMontrer(surLaCote, []))).projeter(-61, 16);

      expect(terresCarteSimplifiee(surLaCote, [], cote)).toMatch(new RegExp(`^M${Math.round(x)} ${Math.round(y)}l`));
    });
  }

  it("suit l'emprise des trajectoires prévues, comme le dessin", () => {
    const prevision = { avis: "14", trajectoire: [[[-58.2, 16.8], [-40, 30]]] as [number, number][][], cone: [] };
    const sansPrevision = terresCarteSimplifiee([systeme(-58.2, 16.8)], [], cote);
    const avecPrevision = terresCarteSimplifiee([systeme(-58.2, 16.8)], [prevision], cote);

    expect(avecPrevision).not.toEqual(sansPrevision);
  });

  it("ne dessine rien hors du cadre", () => {
    expect(terresCarteSimplifiee([systeme(-58.2, 16.8)], [], [[[10, 50], [11, 50], [11, 51]]])).toBe("");
  });
});

describe("terresAutourDesIles (US-28)", () => {
  const systemes = [systeme(-58.2, 16.8)];
  const martinique = ILES.find((ile) => ile.slug === "martinique")!;

  it("projette les côtes dans le cadre de chaque île, comme le dessin centré sur elle", () => {
    const { projeter } = cadreSvg(cadrageIle(martinique, systemes, {}));
    const { x, y } = projeter(...CENTRES.Martinique);
    const dessin = polygones(terresAutourDesIles([martinique], systemes, {}).martinique!);

    expect(dessin.some((polygone) => dans([x, y], polygone))).toBe(true);
  });

  it(`pèse moins de ${POIDS_MAX / 1000} ko par île`, () => {
    for (const [slug, terres] of Object.entries(terresAutourDesIles(ILES, systemes, {}))) {
      expect(new TextEncoder().encode(terres).length, slug).toBeLessThan(POIDS_MAX);
    }
  });
});
