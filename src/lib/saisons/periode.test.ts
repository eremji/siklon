import { describe, expect, it } from "vitest";
import { saisonsAAfficher } from "./periode";

// Heures UTC ; les Antilles sont à UTC−4 toute l'année.
describe("saisonsAAfficher : la plus récente saison commencée, puis la précédente", () => {
  it("pendant la saison, montre d'abord la saison en cours", () => {
    expect(saisonsAAfficher(new Date("2027-08-15T12:00:00Z"))).toEqual([
      { annee: 2027, enCours: true },
      { annee: 2026, enCours: false },
    ]);
  });

  it("commence la saison le 1er juin à minuit, heure des Antilles", () => {
    expect(saisonsAAfficher(new Date("2027-06-01T03:59:00Z"))[0]).toEqual({ annee: 2026, enCours: false });
    expect(saisonsAAfficher(new Date("2027-06-01T04:00:00Z"))[0]).toEqual({ annee: 2027, enCours: true });
  });

  it("termine la saison le 30 novembre au soir, heure des Antilles", () => {
    expect(saisonsAAfficher(new Date("2027-12-01T03:59:00Z"))[0]).toEqual({ annee: 2027, enCours: true });
    expect(saisonsAAfficher(new Date("2027-12-01T04:00:00Z"))[0]).toEqual({ annee: 2027, enCours: false });
  });

  it("hors saison, montre d'abord la dernière saison terminée", () => {
    expect(saisonsAAfficher(new Date("2026-12-07T12:00:00Z"))).toEqual([
      { annee: 2026, enCours: false },
      { annee: 2025, enCours: false },
    ]);
    expect(saisonsAAfficher(new Date("2027-03-10T12:00:00Z"))).toEqual([
      { annee: 2026, enCours: false },
      { annee: 2025, enCours: false },
    ]);
  });

  it("ouvre la nouvelle saison dès une tempête formée avant le 1er juin", () => {
    expect(saisonsAAfficher(new Date("2027-05-20T12:00:00Z"), true)).toEqual([
      { annee: 2027, enCours: true },
      { annee: 2026, enCours: false },
    ]);
  });
});
