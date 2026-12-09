import { describe, expect, it } from "vitest";
import { NIVEAUX } from "@/lib/vigilance/niveaux";
import { CHECKLISTS } from "./contenu";
import { consigneSousTitre, TITRES_COURTS, titreGeste } from "./titres";

const ids = NIVEAUX.flatMap((niveau) => CHECKLISTS.fr[niveau].sections.flatMap((section) => section.elements.map(({ id }) => id)));

describe("titres courts des gestes (US-26)", () => {
  it("donne un titre court à chacun des 72 gestes, en français et en anglais", () => {
    expect(ids).toHaveLength(72);
    for (const langue of ["fr", "en"] as const) {
      expect(Object.keys(TITRES_COURTS[langue]).sort()).toEqual([...ids].sort());
      for (const id of ids) expect(TITRES_COURTS[langue][id]).not.toBe("");
    }
  });

  it("reprend les titres validés le 2026-12-07", () => {
    expect(titreGeste("vert-eau", "fr")).toBe("Eau : 9 litres par personne");
    expect(titreGeste("vert-eau", "en")).toBe("Water: 9 liters per person");
    expect(titreGeste("orange-carburant", "fr")).toBe("Faire le plein");
    expect(titreGeste("rouge-reseaux", "en")).toBe("Turn off gas, power, water if asked");
    expect(titreGeste("violet-oeil", "fr")).toBe("Se méfier du calme de l'œil");
    expect(titreGeste("gris-entraide", "en")).toBe("Help your neighbors");
  });

  it("n'affiche pas la consigne sous un titre qui la répète", () => {
    expect(consigneSousTitre("Consolider le logement", "Consolider le logement.")).toBeNull();
    expect(consigneSousTitre("Faire le plein", "Faire le plein de carburant.")).toBe("Faire le plein de carburant.");
  });

  it("revient à la consigne seule pour un geste sans titre validé", () => {
    expect(titreGeste("inconnu", "fr")).toBeNull();
  });
});
