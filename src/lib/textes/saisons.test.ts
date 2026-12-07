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
