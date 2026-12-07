import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/[langue]/actions", () => ({ choisirIle: vi.fn() }));

import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import { ILES } from "@/lib/iles";
import { ChoixIle } from "./ChoixIle";

// US-24 (#197) : sans compte, le visiteur choisit l'île affichée par l'accueil.
describe("ChoixIle", () => {
  it("propose toutes les îles, avec un champ nommé et un bouton", () => {
    render(<ChoixIle langue="fr" />);
    const champ = screen.getByRole("combobox", { name: "Île" });
    expect(screen.getAllByRole("option")).toHaveLength(ILES.length);
    expect(screen.getByRole("option", { name: "Guadeloupe" })).toHaveValue("guadeloupe");
    expect(champ).toBeRequired();
    expect(screen.getByRole("button", { name: "Afficher cette île" })).toBeInTheDocument();
  });

  it("présélectionne l'île déjà choisie", () => {
    render(<ChoixIle langue="fr" ileChoisie="martinique" />);
    expect(screen.getByRole("combobox", { name: "Île" })).toHaveValue("martinique");
  });

  it("envoie la langue de la page avec le formulaire", () => {
    const { container } = render(
      <FournisseurLangue langue="en">
        <ChoixIle langue="en" />
      </FournisseurLangue>,
    );
    expect(container.querySelector('input[name="langueInterface"]')).toHaveValue("en");
    expect(screen.getByRole("combobox", { name: "Island" })).toBeInTheDocument();
  });
});
