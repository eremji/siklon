import { describe, expect, it, vi } from "vitest";

const racine = vi.hoisted(() => ({ langue: "fr" }));
vi.mock("next/root-params", () => ({ langue: async () => racine.langue }));
// Options reçues par next/font, relevées à l'import du module (avant tout test).
const polices = vi.hoisted(() => ({ titre: [] as unknown[], texte: [] as unknown[] }));
vi.mock("next/font/google", () => ({
  Bricolage_Grotesque: (options: unknown) => (polices.titre.push(options), { variable: "titre" }),
  Atkinson_Hyperlegible_Next: (options: unknown) => (polices.texte.push(options), { variable: "texte" }),
}));

import { generateMetadata } from "./layout";

describe("métadonnées de la mise en page racine", () => {
  it.each([
    ["fr", "Suivi des cyclones tropicaux pour les Antilles."],
    ["en", "Tropical cyclone tracking for the Caribbean."],
  ])("donnent le titre et la description du site en %s", async (langue, description) => {
    racine.langue = langue;
    expect(await generateMetadata()).toMatchObject({ title: "Siklon", description });
  });
});

// Refonte G (#196, DESIGN.md « Typographie ») : polices servies par next/font, latin seulement.
describe("polices de la mise en page racine", () => {
  it("prend Bricolage Grotesque pour les titres", () => {
    expect(polices.titre).toEqual([expect.objectContaining({ subsets: ["latin"], variable: "--police-titre" })]);
  });

  it("prend Atkinson Hyperlegible Next pour le reste du texte", () => {
    expect(polices.texte).toEqual([expect.objectContaining({ subsets: ["latin"], variable: "--police-texte" })]);
  });
});
