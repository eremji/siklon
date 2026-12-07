import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import { trouverIle } from "@/lib/iles";
import type { AlerteIle } from "@/lib/partage/ile";
import { BlocConsigneIle } from "./BlocConsigneIle";

// US-24 (#197) : le grand bloc de l'accueil, à la couleur de la vigilance de l'île.
const guadeloupe = trouverIle("guadeloupe")!;
const misAJour = "2026-09-10T14:00:00.000Z";
const vigilance = (niveau: "orange" | "rouge" | "vert"): AlerteIle => ({
  source: "meteo-france",
  etat: { etat: "ok", niveau, misAJour },
});

function bloc() {
  return screen.getByRole("region", { name: "Guadeloupe" });
}

describe("BlocConsigneIle", () => {
  it("donne le nom de l'île, le niveau en toutes lettres, la consigne, la source et l'heure", () => {
    render(<BlocConsigneIle ile={guadeloupe} alerte={vigilance("orange")} langue="fr" />);
    const region = bloc();
    expect(within(region).getByRole("heading", { level: 2, name: "Guadeloupe" })).toBeInTheDocument();
    expect(region).toHaveTextContent("Vigilance orange");
    expect(region).toHaveTextContent("Préparez-vous.");
    expect(region).toHaveTextContent("Source : Météo-France, mise à jour du 10 septembre à 10 h 00");
  });

  it("prend la couleur de la vigilance en cours", () => {
    render(<BlocConsigneIle ile={guadeloupe} alerte={vigilance("orange")} langue="fr" />);
    expect(bloc()).toHaveClass("bg-vig-orange", "text-on-vig-clair");
  });

  it("mène à la page de l'île, dans la langue de la page", () => {
    render(
      <FournisseurLangue langue="en">
        <BlocConsigneIle ile={guadeloupe} alerte={vigilance("orange")} langue="en" />
      </FournisseurLangue>,
    );
    expect(within(bloc()).getByRole("link", { name: "Open the Guadeloupe page" })).toHaveAttribute("href", "/en/iles/guadeloupe");
  });

  it("dessine des isobares décoratives en dessous du rouge", () => {
    const { container } = render(<BlocConsigneIle ile={guadeloupe} alerte={vigilance("orange")} langue="fr" />);
    const isobares = container.querySelector("[data-isobares]");
    expect(isobares).toHaveAttribute("aria-hidden", "true");
    expect(isobares?.querySelectorAll("ellipse")).toHaveLength(7);
  });

  it("n'a pas d'isobares en vigilance rouge : écran d'action", () => {
    const { container } = render(<BlocConsigneIle ile={guadeloupe} alerte={vigilance("rouge")} langue="fr" />);
    expect(container.querySelector("[data-isobares]")).toBeNull();
    expect(bloc()).toHaveTextContent("Protégez-vous.");
  });

  it("dit quand la dernière mise à jour a échoué", () => {
    render(
      <BlocConsigneIle
        ile={guadeloupe}
        alerte={{ source: "meteo-france", etat: { etat: "ok", niveau: "vert", misAJour, echecLe: "2026-09-10T15:00:00.000Z" } }}
        langue="fr"
      />,
    );
    expect(bloc()).toHaveTextContent("La mise à jour de la vigilance Météo-France a échoué");
  });
});
