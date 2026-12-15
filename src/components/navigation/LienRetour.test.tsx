import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import { LienRetour } from "./LienRetour";

describe("LienRetour", () => {
  it("mène à la page parente dans la langue en cours, nommé par son seul texte", () => {
    render(
      <FournisseurLangue langue="en">
        <LienRetour href="/historique">All islands</LienRetour>
      </FournisseurLangue>,
    );
    expect(screen.getByRole("link", { name: "All islands" })).toHaveAttribute("href", "/en/historique");
  });

  it("porte un chevron en trait décoratif et une cible de 44 px (DESIGN.md)", () => {
    const { container } = render(<LienRetour href="/historique">Toutes les îles</LienRetour>);
    const lien = screen.getByRole("link", { name: "Toutes les îles" });
    expect(lien).toHaveClass("min-h-11", "font-bold", "text-accent");
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
