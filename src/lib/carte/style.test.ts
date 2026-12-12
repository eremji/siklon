import { describe, expect, it } from "vitest";
import type { Prevision } from "@/lib/nhc/previsions";
import { JETONS_CARTE, styleCarte } from "./style";

const couleurs = {
  mer: "#CFE7E4",
  terre: "#3F6B4F",
  frontiere: "#6B8287",
  cone: "#B91C1C",
  trajectoire: "#10292E",
  halo: "#FFFFFF",
  surveillance: "#4F5559",
};

const prevision: Prevision = {
  avis: "14",
  trajectoire: [
    [
      [-58.2, 16.8],
      [-61.6, 18.0],
    ],
  ],
  cone: [
    [
      [
        [-58.2, 17.0],
        [-61.6, 18.9],
        [-61.6, 17.1],
        [-58.2, 17.0],
      ],
    ],
  ],
};

function peinture(style: ReturnType<typeof styleCarte>) {
  return Object.fromEntries(style.layers.map((couche) => [couche.id, couche.paint]));
}

describe("styleCarte", () => {
  it("trace en pointillé le cercle de surveillance de l'île choisie (US-28)", () => {
    const cercle: [number, number][] = [
      [-61.5, 16.2],
      [-61.6, 16.3],
      [-61.5, 16.2],
    ];
    const style = styleCarte(couleurs, [], false, cercle);

    expect(style.sources.surveillance.data.features).toEqual([
      { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: cercle } },
    ]);
    // Liseré clair dessous : le cercle passe aussi sur les grandes îles.
    expect(peinture(style)["surveillance-halo"]).toEqual({ "line-color": "#FFFFFF", "line-width": 4 });
    expect(peinture(style).surveillance).toEqual({
      "line-color": "#4F5559",
      "line-width": 2,
      "line-dasharray": [2, 1.5],
    });
  });

  it("garde une source de surveillance vide sans île choisie", () => {
    expect(styleCarte(couleurs).sources.surveillance.data.features).toEqual([]);
  });

  it("lit ses couleurs dans les jetons de DESIGN.md", () => {
    expect(JETONS_CARTE).toEqual({
      mer: "--map-sea",
      terre: "--map-land",
      frontiere: "--field",
      cone: "--danger",
      trajectoire: "--text",
      halo: "--surface",
      surveillance: "--text-2",
    });
  });

  it("peint la mer et les frontières des tuiles avec les couleurs fournies", () => {
    const couches = peinture(styleCarte(couleurs));

    expect(couches.mer).toEqual({ "fill-color": "#CFE7E4" });
    expect(couches.frontieres).toMatchObject({ "line-color": "#6B8287" });
  });

  it("prend la mer pour fond tant qu'aucune tuile n'est chargée : sans tuiles, pas d'aplat de terre", () => {
    const style = styleCarte(couleurs);

    expect(style.layers[0]).toEqual({ id: "fond", type: "background", paint: { "background-color": "#CFE7E4" } });
  });

  it("prend la terre pour fond une fois les tuiles chargées, l'eau des tuiles étant dessinée par-dessus", () => {
    const couches = peinture(styleCarte(couleurs, [], true));

    expect(couches.fond).toEqual({ "background-color": "#3F6B4F" });
  });

  it("trace le cône et la trajectoire de chaque prévision", () => {
    const style = styleCarte(couleurs, [prevision]);
    const source = style.sources.previsions;

    expect(source.type).toBe("geojson");
    expect(source.data.features.map((f) => [f.properties.genre, f.geometry.type])).toEqual([
      ["cone", "Polygon"],
      ["trajectoire", "LineString"],
    ]);
    const couches = peinture(style);
    expect(couches["cone-fond"]).toMatchObject({ "fill-color": "#B91C1C" });
    expect(couches["cone-contour"]).toMatchObject({ "line-color": "#B91C1C" });
    expect(couches.trajectoire).toMatchObject({ "line-color": "#10292E" });
    expect(couches["trajectoire-halo"]).toMatchObject({ "line-color": "#FFFFFF" });
  });

  it("garde les mêmes couches sans prévision, avec une source vide", () => {
    const sans = styleCarte(couleurs);

    expect(sans.sources.previsions.data.features).toEqual([]);
    expect(sans.layers.map((c) => c.id)).toEqual(styleCarte(couleurs, [prevision]).layers.map((c) => c.id));
  });

  it("ne charge des tuiles que depuis OpenFreeMap, en HTTPS", () => {
    const { sources } = styleCarte(couleurs);

    expect(new URL(sources.openmaptiles.url).origin).toBe("https://tiles.openfreemap.org");
  });
});
