import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";

const racine = vi.hoisted(() => ({ langue: "fr" }));
vi.mock("next/root-params", () => ({ langue: async () => racine.langue }));

import Home from "./page";

// Composant serveur asynchrone (lecture du flux NHC) : couvert par les tests e2e.
vi.mock("@/components/systemes/SystemesActifs", () => ({
  SystemesActifs: () => <p>Systèmes simulés</p>,
}));

const proprietes = { params: Promise.resolve({ langue: "fr" }), searchParams: Promise.resolve({}) };

describe("Accueil", () => {
  it("affiche le nom de l'application, en logo (US-07c)", async () => {
    render(await Home(proprietes));
    const titre = screen.getByRole("heading", { level: 1, name: "Siklon" });
    expect(within(titre).getByRole("img", { name: "Siklon" })).toBeInTheDocument();
  });

  it("présente les systèmes actifs de l'Atlantique", async () => {
    render(await Home(proprietes));
    expect(
      screen.getByRole("region", { name: "Systèmes actifs dans l'Atlantique" }),
    ).toHaveTextContent("Systèmes simulés");
  });

  it("ne répète pas l'essentiel des îles suivies : il est sur l'accueil (US-24, décision du 2026-12-15)", async () => {
    render(await Home(proprietes));
    expect(screen.getAllByRole("region").map((region) => region.getAttribute("aria-label") ?? region.id)).not.toContain("Guadeloupe");
    expect(screen.queryByText(/Vigilance/)).toBeNull();
  });

  it("ne double pas l'entrée « Mon île » de la barre de navigation", async () => {
    render(await Home(proprietes));
    expect(screen.queryByRole("link", { name: /Mon île/ })).not.toBeInTheDocument();
  });

  it("rappelle de suivre les consignes officielles", async () => {
    render(await Home(proprietes));
    expect(
      screen.getByText("Siklon ne remplace pas les consignes officielles. Suivez les autorités locales."),
    ).toBeInTheDocument();
  });

  it("en anglais, présente les systèmes actifs en anglais (US-10)", async () => {
    racine.langue = "en";
    render(<FournisseurLangue langue="en">{await Home(proprietes)}</FournisseurLangue>);
    racine.langue = "fr";
    expect(screen.getByRole("region", { name: "Active systems in the Atlantic" })).toBeInTheDocument();
    expect(screen.getByText("Siklon does not replace official instructions. Follow local authorities.")).toBeInTheDocument();
  });
});
