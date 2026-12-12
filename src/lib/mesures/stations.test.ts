// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ILES } from "../iles";
import { nomStation, STATIONS_MESURES } from "./stations";

describe("STATIONS_MESURES", () => {
  it("ne cite que des îles connues et des numéros de poste uniques", () => {
    const slugs = ILES.map((i) => i.slug);
    for (const slug of Object.keys(STATIONS_MESURES)) expect(slugs).toContain(slug);
    const postes = Object.values(STATIONS_MESURES).flat().map((s) => s.poste);
    expect(new Set(postes).size).toBe(postes.length);
    for (const poste of postes) expect(poste).toMatch(/^97[12]\d{5}$/);
  });

  it("donne le nom d'une station, ou son numéro si elle est inconnue", () => {
    expect(nomStation("97101015")).toBe("Le Raizet");
    expect(nomStation("97199999")).toBe("97199999");
  });
});
