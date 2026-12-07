import { describe, expect, it, vi } from "vitest";

const racine = vi.hoisted(() => ({ langue: "fr" }));
vi.mock("next/root-params", () => ({ langue: async () => racine.langue }));
// Lectures de la base et du NHC (serveur seulement) : couvertes par leurs propres tests et par les e2e.
vi.mock("@/lib/saisons/chargement", () => ({ chargerBilans: vi.fn() }));
vi.mock("@/lib/nhc/lecture", () => ({ fluxNhc: vi.fn() }));

import { generateMetadata } from "./page";

describe("page des saisons", () => {
  it.each([
    ["fr", "Saisons cycloniques · Siklon"],
    ["en", "Hurricane seasons · Siklon"],
  ])("donne le titre de l'onglet en %s", async (langue, titre) => {
    racine.langue = langue;
    expect(await generateMetadata()).toMatchObject({ title: titre });
  });
});
