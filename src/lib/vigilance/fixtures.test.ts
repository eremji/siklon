import { describe, expect, it } from "vitest";
import { etatFixture, fixtureDemandee, MIS_A_JOUR_FIXTURE } from "./fixtures";

describe("mode fixture de la vigilance (tests e2e)", () => {
  it("reste inactif sans VIGILANCE_FIXTURES=1", () => {
    expect(fixtureDemandee({}, "rouge")).toBeNull();
    expect(fixtureDemandee({ VIGILANCE_FIXTURES: "true" }, "rouge")).toBeNull();
  });

  it("reste inactif sur Vercel, même si la variable est définie", () => {
    expect(fixtureDemandee({ VIGILANCE_FIXTURES: "1", VERCEL_ENV: "preview" }, "rouge")).toBeNull();
  });

  it("choisit la fixture demandée, ou le vert par défaut", () => {
    expect(fixtureDemandee({ VIGILANCE_FIXTURES: "1" }, "violet")).toBe("violet");
    expect(fixtureDemandee({ VIGILANCE_FIXTURES: "1" }, "indisponible")).toBe("indisponible");
    expect(fixtureDemandee({ VIGILANCE_FIXTURES: "1" }, "inconnue")).toBe("vert");
    expect(fixtureDemandee({ VIGILANCE_FIXTURES: "1" }, undefined)).toBe("vert");
  });

  it("produit l'état correspondant", () => {
    expect(etatFixture("jaune")).toEqual({ etat: "ok", niveau: "jaune", misAJour: MIS_A_JOUR_FIXTURE });
    expect(etatFixture("indisponible")).toEqual({ etat: "indisponible" });
  });

  it("donne deux phénomènes en vigilance à l'orange et au rouge, aucun au vert (US-30)", () => {
    const niveaux = (nom: "vert" | "orange" | "rouge") => {
      const etat = etatFixture(nom);
      return etat.etat === "ok" ? etat.phenomenes?.map((p) => [p.phenomene, p.niveau]) : undefined;
    };
    expect(niveaux("orange")).toEqual([
      ["vent", "orange"],
      ["vagues-submersion", "jaune"],
      ["cyclone", "vert"],
    ]);
    expect(niveaux("rouge")).toEqual([
      ["cyclone", "rouge"],
      ["vent", "orange"],
    ]);
    expect(niveaux("vert")).toEqual([
      ["vent", "vert"],
      ["cyclone", "vert"],
    ]);
  });

  it("simule un Météo-France muet : dernier niveau connu jaune, mise à jour échouée (US-11)", () => {
    expect(fixtureDemandee({ VIGILANCE_FIXTURES: "1" }, "ancien")).toBe("ancien");
    expect(etatFixture("ancien")).toEqual({
      etat: "ok",
      niveau: "jaune",
      misAJour: MIS_A_JOUR_FIXTURE,
      echecLe: "2026-11-09T13:00:00.000Z",
    });
  });
});
