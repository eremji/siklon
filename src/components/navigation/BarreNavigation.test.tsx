import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BarreNavigation, BarreNavigationSansSection } from "./BarreNavigation";

const chemin = vi.hoisted(() => ({ actuel: "/fr" }));
vi.mock("next/navigation", () => ({ usePathname: () => chemin.actuel }));

function onglets() {
  const barre = screen.getByRole("navigation", { name: "Navigation principale" });
  return within(barre).getAllByRole("link");
}

function onglet(nom: string) {
  const barre = screen.getByRole("navigation", { name: "Navigation principale" });
  return within(barre).getByRole("link", { name: nom });
}

function actif() {
  return onglets()
    .filter((lien) => lien.getAttribute("aria-current") === "page")
    .map((lien) => lien.textContent);
}

// Refonte G (#196, DESIGN.md « Navigation ») : 4 onglets (décision 7). Alertes est venu avec sa page
// (US-29, #202). Depuis l'US-24 (#197), Accueil est `/` et la carte `/carte`.
describe("BarreNavigation", () => {
  it("a quatre onglets dans l'ordre Accueil, Carte, Alertes, Compte", () => {
    chemin.actuel = "/fr";
    render(<BarreNavigation langue="fr" />);
    expect(onglets().map((lien) => lien.textContent)).toEqual(["Accueil", "Carte", "Alertes", "Compte"]);
  });

  it("mène aux pages existantes, dans la langue de la page", () => {
    chemin.actuel = "/fr";
    render(<BarreNavigation langue="fr" />);
    expect(onglet("Accueil")).toHaveAttribute("href", "/fr");
    expect(onglet("Carte")).toHaveAttribute("href", "/fr/carte");
    expect(onglet("Alertes")).toHaveAttribute("href", "/fr/alertes");
    expect(onglet("Compte")).toHaveAttribute("href", "/fr/compte");
  });

  it("dessine une icône décorative par onglet", () => {
    chemin.actuel = "/fr";
    render(<BarreNavigation langue="fr" />);
    for (const lien of onglets()) {
      expect(lien.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }
  });

  it.each([
    ["/fr/iles", "Accueil"],
    ["/en/iles/guadeloupe", "Accueil"],
    ["/fr/iles/guadeloupe/checklist", "Accueil"],
    ["/fr/iles/guadeloupe/alerte", "Accueil"],
    ["/fr/historique", "Accueil"],
    ["/en/historique/AL091979", "Accueil"],
    ["/fr", "Accueil"],
    ["/en", "Accueil"],
    ["/fr/carte", "Carte"],
    ["/en/carte", "Carte"],
    ["/fr/systemes/al112026", "Carte"],
    ["/fr/alertes", "Alertes"],
    ["/en/alertes", "Alertes"],
    ["/fr/compte", "Compte"],
    ["/fr/compte/connexion", "Compte"],
    ["/en/compte/inscription", "Compte"],
  ])("sur %s, marque %s comme seul onglet en cours", (actuel, attendu) => {
    chemin.actuel = actuel;
    render(<BarreNavigation langue="fr" />);
    expect(actif()).toEqual([attendu]);
  });

  it("ne marque aucun onglet sur une page hors des quatre sections", () => {
    chemin.actuel = "/fr/confidentialite";
    render(<BarreNavigation langue="fr" />);
    expect(actif()).toEqual([]);
  });

  it("sans adresse connue (prérendu), n'a aucun onglet en cours", () => {
    render(<BarreNavigationSansSection langue="fr" />);
    expect(onglets()).toHaveLength(4);
    expect(actif()).toEqual([]);
  });
});

describe("BarreNavigation en anglais", () => {
  it("affiche ses libellés en anglais", () => {
    chemin.actuel = "/en/iles";
    render(<BarreNavigation langue="en" />);
    const barre = screen.getByRole("navigation", { name: "Main navigation" });
    expect(within(barre).getAllByRole("link").map((lien) => lien.textContent)).toEqual(["Home", "Map", "Alerts", "Account"]);
    expect(within(barre).getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
    expect(within(barre).getByRole("link", { name: "Account" })).toHaveAttribute("href", "/en/compte");
  });
});
