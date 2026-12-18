import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const racine = vi.hoisted(() => ({ langue: "fr" }));
vi.mock("next/root-params", () => ({ langue: async () => racine.langue }));

// Composant serveur asynchrone (session, cookie, base, flux NHC) : couvert par FilAlertes.test.tsx et les e2e.
vi.mock("@/components/alertes/ContenuAlertes", () => ({
  ContenuAlertes: ({ langue }: { langue: string }) => <p>Fil simulé ({langue})</p>,
}));

import Page, { generateMetadata } from "./page";

// US-29 (#202), livraison 2 : l'onglet Alertes.
describe("page Alertes", () => {
  const props = { params: Promise.resolve({ langue: "fr" }), searchParams: Promise.resolve({}) };

  it("affiche son titre, ce qu'elle montre, le fil et la mention officielle", async () => {
    render(await Page(props));
    expect(screen.getByRole("heading", { level: 1, name: "Alertes" })).toBeInTheDocument();
    expect(screen.getByText(/Ce qui a changé pour vos îles, du plus récent au plus ancien/)).toBeInTheDocument();
    expect(screen.getByText("Fil simulé (fr)")).toBeInTheDocument();
    expect(screen.getByText(/Siklon ne remplace pas les consignes officielles/)).toBeInTheDocument();
  });

  it("titre d'écran G, suivi de son introduction en texte secondaire (#206)", async () => {
    render(await Page(props));
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("font-extrabold", "text-[32px]");
    expect(screen.getByText(/Ce qui a changé pour vos îles/)).toHaveClass("text-muted");
  });

  it("titre d'onglet du navigateur", async () => {
    expect(await generateMetadata()).toMatchObject({ title: "Alertes · Siklon" });
  });
});
