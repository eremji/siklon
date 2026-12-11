import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import { FournisseurIleCarte, useIleCarte } from "./ContexteIleCarte";
import { SelecteurIle } from "./SelecteurIle";

// Adresse vue par Next ; null hors de son routeur, comme dans les autres tests.
const adresse = vi.hoisted(() => ({ parametres: null as URLSearchParams | null }));
vi.mock("next/navigation", () => ({ useSearchParams: () => adresse.parametres }));

function IleAffichee() {
  return <p data-testid="choisie">{useIleCarte().choisie?.slug ?? "aucune"}</p>;
}

describe("SelecteurIle", () => {
  afterEach(() => {
    window.history.replaceState(null, "", "/");
    adresse.parametres = null;
  });

  it("propose un bouton par île suivie et marque l'île de départ", () => {
    render(
      <FournisseurIleCarte slugs={["guadeloupe", "saint-martin"]} depart="saint-martin">
        <SelecteurIle />
      </FournisseurIleCarte>,
    );

    const groupe = screen.getByRole("group", { name: "Centrer la carte sur une île" });
    expect(groupe).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guadeloupe" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Saint-Martin" })).toHaveAttribute("aria-pressed", "true");
  });

  it("choisit l'île touchée et l'inscrit dans l'adresse, sans quitter la page", async () => {
    window.history.replaceState(null, "", "/fr/carte");
    render(
      <FournisseurIleCarte slugs={["guadeloupe", "saint-martin"]} depart="guadeloupe">
        <SelecteurIle />
        <IleAffichee />
      </FournisseurIleCarte>,
    );

    await userEvent.click(screen.getByRole("button", { name: "Saint-Martin" }));

    expect(screen.getByRole("button", { name: "Saint-Martin" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("choisie")).toHaveTextContent("saint-martin");
    expect(window.location.pathname).toBe("/fr/carte");
    expect(window.location.search).toBe("?ile=saint-martin");
  });

  it("fait défiler la rangée jusqu'au bouton de l'île choisie, hors de l'écran sur un téléphone", () => {
    vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (this: HTMLElement) {
      return this.getAttribute("aria-pressed") === "true" ? 300 : 0;
    });
    render(
      <FournisseurIleCarte slugs={["guadeloupe", "martinique", "saint-martin"]} depart="saint-martin">
        <SelecteurIle />
      </FournisseurIleCarte>,
    );

    expect(screen.getByRole("group").scrollLeft).toBeGreaterThan(200);
    vi.restoreAllMocks();
  });

  it("n'affiche aucun bouton pour une seule île, qui reste choisie", () => {
    render(
      <FournisseurIleCarte slugs={["martinique"]} depart="martinique">
        <SelecteurIle />
        <IleAffichee />
      </FournisseurIleCarte>,
    );

    expect(screen.queryByRole("group")).not.toBeInTheDocument();
    expect(screen.getByTestId("choisie")).toHaveTextContent("martinique");
  });

  it("garde l'île de départ même si elle n'est pas suivie (lien depuis sa page), sans marquer de bouton", () => {
    render(
      <FournisseurIleCarte slugs={["guadeloupe", "martinique"]} depart="barbade">
        <SelecteurIle />
        <IleAffichee />
      </FournisseurIleCarte>,
    );

    expect(screen.getByTestId("choisie")).toHaveTextContent("barbade");
    for (const bouton of screen.getAllByRole("button")) expect(bouton).toHaveAttribute("aria-pressed", "false");
  });

  it("suit une nouvelle adresse quand la page est gardée en mémoire (lien d'une autre île, onglet Carte)", () => {
    const slugs = ["guadeloupe", "martinique"];
    const page = () => (
      <FournisseurIleCarte slugs={slugs} depart="guadeloupe">
        <IleAffichee />
      </FournisseurIleCarte>
    );
    adresse.parametres = new URLSearchParams("ile=guadeloupe");
    const { rerender } = render(page());

    adresse.parametres = new URLSearchParams("ile=barbade");
    rerender(page());
    expect(screen.getByTestId("choisie")).toHaveTextContent("barbade");

    adresse.parametres = new URLSearchParams();
    rerender(page());
    expect(screen.getByTestId("choisie")).toHaveTextContent("guadeloupe");
  });

  it("sans fournisseur ni île, aucune île n'est choisie", () => {
    render(<IleAffichee />);
    expect(screen.getByTestId("choisie")).toHaveTextContent("aucune");
  });

  it("en anglais, nomme le groupe et les îles en anglais (US-10)", () => {
    render(
      <FournisseurLangue langue="en">
        <FournisseurIleCarte slugs={["guadeloupe", "saint-martin"]} depart="guadeloupe">
          <SelecteurIle />
        </FournisseurIleCarte>
      </FournisseurLangue>,
    );

    expect(screen.getByRole("group", { name: "Center the map on an island" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Saint Martin" })).toBeInTheDocument();
  });
});
