import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EnTete, EnTeteSansPage } from "./EnTete";
import { FournisseurLangue } from "./langue/ContexteLangue";

const chemin = vi.hoisted(() => ({ actuel: "/fr/iles" }));
vi.mock("next/navigation", () => ({ usePathname: () => chemin.actuel }));

// US-32 (#223) : confidentialité et langue en haut de chaque page (layout racine).
describe("EnTete", () => {
  it("mène à la page de confidentialité depuis chaque page", () => {
    chemin.actuel = "/fr/iles";
    render(<EnTete langue="fr" />);
    const lien = within(screen.getByRole("banner")).getByRole("link", { name: "Confidentialité" });
    expect(lien).toHaveAttribute("href", "/fr/confidentialite");
    expect(lien).not.toHaveAttribute("aria-current");
    expect(lien).toHaveClass("min-h-11");
  });

  it("en anglais, mène à la page Privacy anglaise", () => {
    chemin.actuel = "/en/iles";
    render(
      <FournisseurLangue langue="en">
        <EnTete langue="en" />
      </FournisseurLangue>,
    );
    expect(within(screen.getByRole("banner")).getByRole("link", { name: "Privacy" })).toHaveAttribute(
      "href",
      "/en/confidentialite",
    );
  });

  it("sur la page de confidentialité, le lien est marqué comme page en cours", () => {
    chemin.actuel = "/fr/confidentialite";
    render(<EnTete langue="fr" />);
    expect(screen.getByRole("link", { name: "Confidentialité" })).toHaveAttribute("aria-current", "page");
  });

  it("propose de passer dans l'autre langue, en dernier (en haut à droite)", () => {
    chemin.actuel = "/en/iles";
    render(<EnTete langue="en" />);
    const liens = within(screen.getByRole("banner")).getAllByRole("link");
    expect(liens.at(-1)).toHaveAccessibleName("Français");
    expect(liens.at(-1)).toHaveAttribute("href", "/api/langue?vers=fr&page=%2Files");
  });

  it("avant de connaître la page (prérendu), garde les deux liens ; la langue suivra le Referer", () => {
    render(<EnTeteSansPage langue="fr" />);
    const banniere = screen.getByRole("banner");
    expect(within(banniere).getByRole("link", { name: "Confidentialité" })).not.toHaveAttribute("aria-current");
    expect(within(banniere).getByRole("link", { name: "English" })).toHaveAttribute("href", "/api/langue?vers=en");
  });
});
