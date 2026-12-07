import { beforeEach, describe, expect, it, vi } from "vitest";

const magasin = vi.hoisted(() => ({ set: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => magasin }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((adresse: string) => {
    throw new Error(`redirect:${adresse}`);
  }),
}));

import { choisirIle } from "./actions";

function formulaire(champs: Record<string, string>) {
  const donnees = new FormData();
  for (const [nom, valeur] of Object.entries(champs)) donnees.set(nom, valeur);
  return donnees;
}

// US-24 (#197) : le visiteur sans compte choisit son île ; elle est mémorisée sur son téléphone.
describe("choisirIle", () => {
  beforeEach(() => magasin.set.mockClear());

  it("mémorise l'île un an et revient à l'accueil dans la langue de la page", async () => {
    await expect(choisirIle(formulaire({ ile: "martinique", langueInterface: "en" }))).rejects.toThrow("redirect:/en");
    expect(magasin.set).toHaveBeenCalledWith(
      "siklon-ile",
      "martinique",
      expect.objectContaining({ maxAge: 365 * 24 * 3600, httpOnly: true, sameSite: "lax", path: "/" }),
    );
  });

  it("n'enregistre pas une île inconnue et revient à l'accueil en français par défaut", async () => {
    await expect(choisirIle(formulaire({ ile: "atlantide", langueInterface: "xx" }))).rejects.toThrow("redirect:/fr");
    expect(magasin.set).not.toHaveBeenCalled();
  });
});
