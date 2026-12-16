import { describe, expect, it, vi } from "vitest";

const racine = vi.hoisted(() => ({ langue: "fr" }));
vi.mock("next/root-params", () => ({ langue: async () => racine.langue }));

// redirect() et notFound() lèvent une erreur dans Next.js : on les remplace par des erreurs lisibles.
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirection vers ${url}`);
  },
  notFound: () => {
    throw new Error("introuvable");
  },
}));

import Page from "./page";

const props = (ile: string) => ({ params: Promise.resolve({ langue: racine.langue, ile }) }) as Parameters<typeof Page>[0];

// Décision du porteur (2026-12-16, #206) : la page alerte d'une île est fondue dans l'onglet Alertes.
describe("ancienne page Alerte d'une île", () => {
  it.each([
    ["fr", "dominique", "/fr/alertes?ile=dominique"],
    ["en", "guadeloupe", "/en/alertes?ile=guadeloupe"],
  ])("en %s, redirige « %s » vers l'onglet Alertes filtré sur l'île", async (langue, ile, cible) => {
    racine.langue = langue;
    await expect(Page(props(ile))).rejects.toThrow(`redirection vers ${cible}`);
  });

  it("une île inconnue reste introuvable", async () => {
    racine.langue = "fr";
    await expect(Page(props("atlantide"))).rejects.toThrow("introuvable");
  });
});
