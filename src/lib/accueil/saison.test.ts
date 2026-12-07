import { describe, expect, it } from "vitest";
import { saisonEnCours } from "./saison";

// US-24 (#197) : le conseil de saison de l'accueil, du 1er juin au 30 novembre, heure des Antilles.
describe("saisonEnCours", () => {
  it.each([
    ["2027-06-01T04:00:00Z", true], // 1er juin, 0 h aux Antilles
    ["2027-06-01T03:59:00Z", false], // encore le 31 mai aux Antilles
    ["2026-09-10T12:00:00Z", true],
    ["2026-12-01T03:59:00Z", true], // encore le 30 novembre aux Antilles
    ["2026-12-01T04:00:00Z", false],
    ["2027-01-15T12:00:00Z", false],
  ])("le %s : %s", (iso, attendu) => {
    expect(saisonEnCours(new Date(iso))).toBe(attendu);
  });
});
