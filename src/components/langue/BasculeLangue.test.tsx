import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BasculeLangue } from "./BasculeLangue";

describe("BasculeLangue", () => {
  it("sur une page en français, propose la même page en anglais, libellé en anglais", () => {
    render(<BasculeLangue langue="fr" page="/iles/guadeloupe" />);
    const lien = screen.getByRole("link", { name: "English" });
    expect(lien).toHaveAttribute("href", "/api/langue?vers=en&page=%2Files%2Fguadeloupe");
    expect(lien).toHaveAttribute("lang", "en");
    expect(lien).toHaveAttribute("hreflang", "en");
  });

  it("sur une page en anglais, propose la même page en français", () => {
    render(<BasculeLangue langue="en" page="/" />);
    const lien = screen.getByRole("link", { name: "Français" });
    expect(lien).toHaveAttribute("href", "/api/langue?vers=fr&page=%2F");
    expect(lien).toHaveAttribute("lang", "fr");
    expect(lien).toHaveAttribute("hreflang", "fr");
  });

  it("offre une zone tactile d'au moins 44 px", () => {
    render(<BasculeLangue langue="fr" page="/" />);
    expect(screen.getByRole("link", { name: "English" })).toHaveClass("min-h-11");
  });

  it("depuis le français, montre le drapeau du Royaume-Uni, décoratif : le nom reste en toutes lettres", () => {
    render(<BasculeLangue langue="fr" page="/" />);
    const lien = screen.getByRole("link", { name: "English" });
    const drapeau = lien.querySelector("svg[data-drapeau]");
    expect(drapeau).toHaveAttribute("data-drapeau", "royaume-uni");
    expect(drapeau).toHaveAttribute("aria-hidden", "true");
    expect(lien).toHaveTextContent("English");
  });

  it("depuis l'anglais, montre le drapeau français", () => {
    render(<BasculeLangue langue="en" page="/" />);
    const lien = screen.getByRole("link", { name: "Français" });
    expect(lien.querySelector("svg[data-drapeau]")).toHaveAttribute("data-drapeau", "france");
    expect(lien.querySelectorAll("svg")).toHaveLength(1);
  });

});
