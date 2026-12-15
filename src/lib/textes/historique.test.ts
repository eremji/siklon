import { describe, expect, it } from "vitest";
import { HISTORIQUE } from "./historique";

describe("textes de l'historique", () => {
  it("lie les deux-points au mot qui précède dans le titre français : il ne passe jamais seul à la ligne", () => {
    expect(HISTORIQUE.fr.ile.titre("Guadeloupe")).toBe("Historique des cyclones : Guadeloupe");
  });

  it("garde le titre anglais sans espace avant les deux-points", () => {
    expect(HISTORIQUE.en.ile.titre("Guadeloupe")).toBe("Hurricane history: Guadeloupe");
  });
});
