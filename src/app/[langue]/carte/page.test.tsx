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
vi.mock("@/components/accueil/ResumesIlesSuivies", () => ({
  ResumesIlesSuivies: () => <section aria-label="Guadeloupe">Vigilance et délai simulés</section>,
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

  it("affiche l'essentiel des îles suivies avant les systèmes actifs et leur carte (US-14)", async () => {
    render(await Home(proprietes));
    const resume = screen.getByRole("region", { name: "Guadeloupe" });
    const systemes = screen.getByRole("region", { name: "Systèmes actifs dans l'Atlantique" });
    expect(resume.compareDocumentPosition(systemes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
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
