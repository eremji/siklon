import { describe, expect, it } from "vitest";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { distanceKm } from "@/lib/distance";
import { trouverIle } from "@/lib/iles";
import type { Prevision } from "@/lib/nhc/previsions";
import { cadrageIle, cercleSurveillance } from "./surveillance";

const marigot = { lat: 18.07, lon: -63.08 };
const saintMartin = trouverIle("saint-martin")!;

describe("cercleSurveillance", () => {
  it("trace un anneau fermé dont chaque point est à RADIUS_WATCH_KM du centre", () => {
    const anneau = cercleSurveillance(marigot, RADIUS_WATCH_KM);

    expect(anneau.length).toBeGreaterThan(32);
    expect(anneau.at(-1)).toEqual(anneau[0]);
    for (const [lon, lat] of anneau) {
      expect(distanceKm(marigot, { lat, lon })).toBeCloseTo(RADIUS_WATCH_KM, 0);
    }
  });
});

describe("cadrageIle", () => {
  const proche = { id: "al09", latitude: 17.25, longitude: -62.0 };
  const lointain = { id: "al13", latitude: 14.0, longitude: -35.0 };
  const prevision: Prevision = {
    avis: "14",
    trajectoire: [
      [
        [-62.0, 17.25],
        [-69.5, 19.2],
      ],
    ],
    cone: [],
  };

  it("cadre le cercle de l'île, le système le plus proche et sa prévision, sans le système lointain", () => {
    const [[ouest, sud], [est, nord]] = cadrageIle(saintMartin, [lointain, proche], { al09: prevision });

    // Le cercle de 300 km autour de Marigot.
    expect(nord).toBeGreaterThan(20.7);
    expect(sud).toBeLessThan(15.5);
    // La trajectoire prévue va jusqu'à 69,5° O.
    expect(ouest).toBeLessThanOrEqual(-69.5);
    // Le système lointain (35° O) n'élargit pas le cadre.
    expect(est).toBeLessThan(-59);
  });

  it("cadre le seul cercle de l'île sans système actif", () => {
    const [[ouest, sud], [est, nord]] = cadrageIle(saintMartin, [], {});

    expect(ouest).toBeLessThan(-65.8);
    expect(est).toBeGreaterThan(-60.4);
    expect(sud).toBeLessThan(15.5);
    expect(nord).toBeGreaterThan(20.7);
    expect(est - ouest).toBeLessThan(7);
  });
});
