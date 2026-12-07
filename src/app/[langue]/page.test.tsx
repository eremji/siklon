import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const racine = vi.hoisted(() => ({ langue: "fr" }));
vi.mock("next/root-params", () => ({ langue: async () => racine.langue }));

// Composant serveur asynchrone (session, cookie, flux NHC) : couvert par Accueil.test.tsx et les e2e.
vi.mock("@/components/accueil/ContenuAccueil", () => ({
  ContenuAccueil: ({ langue }: { langue: string }) => <p>Contenu simulé ({langue})</p>,
}));

import Page from "./page";

// US-24 (#197) : l'onglet Accueil, à la racine : l'app installée s'ouvre dessus.
describe("page Accueil", () => {
  it("affiche le logo, le contenu de l'accueil et la mention officielle", async () => {
    render(await Page());
    const titre = screen.getByRole("heading", { level: 1, name: "Siklon" });
    expect(within(titre).getByRole("img", { name: "Siklon" })).toBeInTheDocument();
    expect(screen.getByText("Contenu simulé (fr)")).toBeInTheDocument();
    expect(screen.getByText(/Siklon ne remplace pas les consignes officielles/)).toBeInTheDocument();
  });
});
