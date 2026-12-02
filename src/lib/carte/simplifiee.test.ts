import { describe, expect, it } from "vitest";
import type { Emprise } from "./emprise";
import { type Etiquette, HAUTEUR_SVG, LARGEUR_SVG, MARGES_SVG, cadreSvg, placerEtiquettes } from "./simplifiee";

const EMPRISE: Emprise = [
  [-80, 10],
  [-60, 20],
];

describe("cadreSvg", () => {
  const { largeur, hauteur, projeter } = cadreSvg(EMPRISE);
  const interieur = {
    gauche: MARGES_SVG.gauche,
    droite: LARGEUR_SVG - MARGES_SVG.droite,
    haut: MARGES_SVG.haut,
    bas: HAUTEUR_SVG - MARGES_SVG.bas,
  };

  it("dessine dans un cadre fixe, comme la carte interactive", () => {
    expect({ largeur, hauteur }).toEqual({ largeur: LARGEUR_SVG, hauteur: HAUTEUR_SVG });
  });

  it("centre l'emprise dans le cadre, marges déduites, le nord en haut", () => {
    const centre = projeter(-70, 15);
    expect(centre.x).toBeCloseTo((interieur.gauche + interieur.droite) / 2, 6);
    expect(centre.y).toBeCloseTo((interieur.haut + interieur.bas) / 2, 6);
    expect(projeter(-70, 16).y).toBeLessThan(centre.y);
    expect(projeter(-69, 15).x).toBeGreaterThan(centre.x);
  });

  it("garde toute l'emprise dans les marges, et la remplit dans au moins une direction", () => {
    const nordOuest = projeter(-80, 20);
    const sudEst = projeter(-60, 10);
    expect(nordOuest.x).toBeGreaterThanOrEqual(interieur.gauche - 1e-6);
    expect(nordOuest.y).toBeGreaterThanOrEqual(interieur.haut - 1e-6);
    expect(sudEst.x).toBeLessThanOrEqual(interieur.droite + 1e-6);
    expect(sudEst.y).toBeLessThanOrEqual(interieur.bas + 1e-6);
    const remplitLargeur = Math.abs(sudEst.x - nordOuest.x - (interieur.droite - interieur.gauche)) < 1e-6;
    const remplitHauteur = Math.abs(sudEst.y - nordOuest.y - (interieur.bas - interieur.haut)) < 1e-6;
    expect(remplitLargeur || remplitHauteur).toBe(true);
  });

  it("raccourcit les degrés de longitude selon la latitude moyenne (15° N)", () => {
    const unDegreLongitude = projeter(-69, 15).x - projeter(-70, 15).x;
    const unDegreLatitude = projeter(-70, 14).y - projeter(-70, 15).y;
    expect(unDegreLongitude / unDegreLatitude).toBeCloseTo(Math.cos((15 * Math.PI) / 180), 6);
  });
});

describe("placerEtiquettes", () => {
  const cadre = { largeur: 400, hauteur: 300 };
  const etiquette = (id: string, x: number, y: number, largeur = 60): Etiquette => ({ id, x, y, largeur });

  it("met le nom à droite du point quand la place est libre", () => {
    const [place] = placerEtiquettes([etiquette("a", 100, 100)], [], cadre);

    expect(place).toMatchObject({ id: "a", cote: "droite" });
    expect(place.x).toBeGreaterThan(100);
  });

  it("passe à gauche quand le nom sortirait du dessin à droite", () => {
    const [place] = placerEtiquettes([etiquette("a", 380, 100)], [], cadre);

    expect(place).toMatchObject({ id: "a", cote: "gauche" });
    expect(place.x).toBeLessThan(380);
  });

  it("évite qu'un nom en chevauche un autre", () => {
    // Deux points très proches : le second nom ne peut pas aller au même endroit.
    const places = placerEtiquettes([etiquette("a", 100, 100), etiquette("b", 104, 103)], [], cadre);

    expect(places.map((p) => p.cote)).toEqual(["droite", "gauche"]);
  });

  it("évite les zones déjà occupées, comme la pastille d'un système", () => {
    const occupee = { x: 100, y: 80, largeur: 120, hauteur: 40 };
    const [place] = placerEtiquettes([etiquette("a", 100, 100)], [occupee], cadre);

    expect(place.cote).toBe("gauche");
  });

  it("omet un nom qui ne trouve aucune place libre, plutôt que de le superposer", () => {
    const partout = { x: 0, y: 0, largeur: 400, hauteur: 300 };
    expect(placerEtiquettes([etiquette("a", 100, 100)], [partout], cadre)).toEqual([]);
  });
});
