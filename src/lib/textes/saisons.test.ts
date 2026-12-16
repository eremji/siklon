import { describe, expect, it } from "vitest";
import { SAISONS } from "./saisons";

describe("textes des saisons (US-18)", () => {
  it("écrit l'écart à la moyenne en toutes lettres", () => {
    const { comparaison } = SAISONS.fr.bilan;
    expect(comparaison(16, 14)).toBe("2 de plus que la moyenne (14)");
    expect(comparaison(3, 3)).toBe("Autant que la moyenne (3)");
    expect(comparaison(1, 7)).toBe("6 de moins que la moyenne (7)");
    expect(SAISONS.en.bilan.comparaison(16, 14)).toBe("2 more than average (14)");
    expect(SAISONS.en.bilan.comparaison(3, 3)).toBe("Same as average (3)");
    expect(SAISONS.en.bilan.comparaison(1, 7)).toBe("6 fewer than average (7)");
  });

  it("accorde les compteurs", () => {
    const { compteurs } = SAISONS.fr.bilan;
    expect(compteurs.tempetesNommees(1)).toBe("tempête nommée");
    expect(compteurs.tempetesNommees(2)).toBe("tempêtes nommées");
    expect(compteurs.ouragansMajeurs(0)).toBe("ouragan majeur");
    expect(SAISONS.en.bilan.compteurs.ouragans(1)).toBe("hurricane");
    expect(SAISONS.en.bilan.compteurs.ouragans(3)).toBe("hurricanes");
  });

  it("écrit la période d'un système en UTC, comme le NHC", () => {
    // Intl sépare les dates par des espaces fines insécables : on les compare à des espaces simples.
    const periode = (debut: Date, fin: Date) => SAISONS.fr.liste.periode(debut, fin).replace(/\s/g, " ");
    expect(periode(new Date("2026-08-27T06:00:00Z"), new Date("2026-08-31T12:00:00Z"))).toBe("27–31 août");
    expect(periode(new Date("2026-08-27T06:00:00Z"), new Date("2026-09-02T12:00:00Z"))).toBe("27 août – 2 sept.");
    expect(SAISONS.en.liste.periode(new Date("2026-08-27T06:00:00Z"), new Date("2026-08-31T12:00:00Z")).replace(/\s/g, " ")).toBe("27 – 31 Aug");
  });

  it("nomme les îles approchées", () => {
    expect(SAISONS.fr.liste.iles(["Saint-Martin", "Porto Rico"])).toBe("Près de Saint-Martin et Porto Rico");
    expect(SAISONS.en.liste.iles(["Saint-Martin", "Puerto Rico"])).toBe("Near Saint-Martin and Puerto Rico");
  });
});

describe("résumé de la saison sur l'accueil (US-18, livraison 3)", () => {
  it("compte les tempêtes nommées et les ouragans en une ligne", () => {
    const { resume } = SAISONS.fr;
    expect(resume(2026, false, 13, 6)).toBe("Saison 2026 : 13 tempêtes nommées, dont 6 ouragans");
    expect(resume(2026, false, 1, 1)).toBe("Saison 2026 : 1 tempête nommée, dont 1 ouragan");
    expect(resume(2026, false, 3, 0)).toBe("Saison 2026 : 3 tempêtes nommées, aucun ouragan");
    expect(resume(2026, false, 0, 0)).toBe("Saison 2026 : aucune tempête nommée");
  });

  it("dit d'une saison en cours qu'elle continue", () => {
    expect(SAISONS.fr.resume(2027, true, 5, 2)).toBe("Saison 2027 en cours : 5 tempêtes nommées, dont 2 ouragans");
    expect(SAISONS.fr.resume(2027, true, 0, 0)).toBe("Saison 2027 en cours : aucune tempête nommée pour l'instant");
  });

  it("en anglais", () => {
    const { resume } = SAISONS.en;
    expect(resume(2026, false, 13, 6)).toBe("2026 season: 13 named storms, including 6 hurricanes");
    expect(resume(2026, false, 1, 1)).toBe("2026 season: 1 named storm, including 1 hurricane");
    expect(resume(2026, false, 3, 0)).toBe("2026 season: 3 named storms, no hurricanes");
    expect(resume(2027, true, 0, 0)).toBe("2027 season so far: no named storms yet");
    expect(resume(2027, true, 5, 2)).toBe("2027 season so far: 5 named storms, including 2 hurricanes");
  });
});
