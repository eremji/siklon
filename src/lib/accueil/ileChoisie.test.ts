import { describe, expect, it } from "vitest";
import { COOKIE_ILE, DUREE_COOKIE_ILE_S, ileDuCookie } from "./ileChoisie";

// US-24 (#197) : sans compte, l'île choisie est mémorisée sur le téléphone par un cookie.
describe("ileChoisie", () => {
  it("nomme le cookie et le garde un an", () => {
    expect(COOKIE_ILE).toBe("siklon-ile");
    expect(DUREE_COOKIE_ILE_S).toBe(365 * 24 * 3600);
  });

  it("retrouve l'île d'un cookie valide", () => {
    expect(ileDuCookie("guadeloupe")?.slug).toBe("guadeloupe");
  });

  it.each([undefined, "", "atlantide", "../compte"])("ignore un cookie absent ou inconnu (%s)", (valeur) => {
    expect(ileDuCookie(valeur)).toBeUndefined();
  });
});
