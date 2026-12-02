import { describe, expect, it } from "vitest";
import { connexionEconome } from "./connexion";

describe("connexionEconome", () => {
  it("est vraie quand le téléphone demande d'économiser les données", () => {
    expect(connexionEconome({ saveData: true, effectiveType: "4g" })).toBe(true);
  });

  it.each(["slow-2g", "2g"])("est vraie sur une connexion %s", (effectiveType) => {
    expect(connexionEconome({ effectiveType })).toBe(true);
  });

  it.each(["3g", "4g"])("est fausse sur une connexion %s sans économiseur de données", (effectiveType) => {
    expect(connexionEconome({ saveData: false, effectiveType })).toBe(false);
  });

  it("est fausse quand le navigateur ne renseigne pas la connexion (Safari, Firefox)", () => {
    expect(connexionEconome(undefined)).toBe(false);
  });
});
