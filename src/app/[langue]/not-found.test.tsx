import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import type { Langue } from "@/lib/langues";

const racine = vi.hoisted(() => ({ langue: "fr" }));
vi.mock("next/root-params", () => ({ langue: async () => racine.langue }));

import { generateMetadata } from "./[...inconnu]/page";
import NotFound from "./not-found";

async function rendre(langue: Langue) {
  racine.langue = langue;
  render(<FournisseurLangue langue={langue}>{await NotFound()}</FournisseurLangue>);
}

describe("page introuvable (US-12)", () => {
  it("le dit, rappelle les consignes officielles et ramène à la carte", async () => {
    await rendre("fr");

    expect(screen.getByRole("heading", { level: 1, name: "Page introuvable" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("Cette adresse ne mène à aucune page de Siklon.");
    expect(
      screen.getByText("Siklon ne remplace pas les consignes officielles. Suivez les autorités locales."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voir les systèmes actifs" })).toHaveAttribute("href", "/fr/carte");
    expect(await generateMetadata()).toMatchObject({ title: "Page introuvable · Siklon" });
  });

  it("existe en anglais (US-10)", async () => {
    await rendre("en");

    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("This address does not lead to any Siklon page.");
    expect(
      screen.getByText("Siklon does not replace official instructions. Follow local authorities."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View active systems" })).toHaveAttribute("href", "/en/carte");
    expect(await generateMetadata()).toMatchObject({ title: "Page not found · Siklon" });
  });
});

describe("page introuvable en G (#206)", () => {
  it("titre d'écran G et action principale de 52 px", async () => {
    await rendre("fr");
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("font-extrabold", "text-[32px]");
    expect(screen.getByRole("link", { name: "Voir les systèmes actifs" })).toHaveClass("min-h-13");
  });
});
