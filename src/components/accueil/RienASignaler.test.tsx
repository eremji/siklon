import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { trouverIle } from "@/lib/iles";
import { RienASignaler } from "./RienASignaler";

// US-24 (#197) : sans système actif, l'accueil le dit, avec l'heure de la dernière vérification NHC
// et un conseil de saison.
const guadeloupe = trouverIle("guadeloupe")!;
const luLe = "2026-12-07T14:00:00.000Z";

describe("RienASignaler", () => {
  it("dit « Rien à signaler » avec l'heure de la dernière vérification NHC", () => {
    render(<RienASignaler luLe={luLe} maintenant={new Date(luLe)} ile={guadeloupe} langue="fr" />);
    expect(screen.getByRole("heading", { level: 2, name: "Rien à signaler" })).toBeInTheDocument();
    expect(screen.getByText(/^Dernière vérification NHC : 7 décembre à 10 h 00/)).toBeInTheDocument();
  });

  it("hors saison, conseille de préparer le kit et mène à la checklist de l'île", () => {
    render(<RienASignaler luLe={luLe} maintenant={new Date(luLe)} ile={guadeloupe} langue="fr" />);
    expect(screen.getByText("La saison reprend le 1er juin : préparez votre kit.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ma checklist" })).toHaveAttribute("href", "/fr/iles/guadeloupe/checklist");
  });

  it("en saison, conseille de vérifier le kit", () => {
    render(<RienASignaler luLe={luLe} maintenant={new Date("2027-07-01T12:00:00Z")} ile={guadeloupe} langue="fr" />);
    expect(screen.getByText("Saison cyclonique en cours : vérifiez votre kit.")).toBeInTheDocument();
  });

  it("sans île choisie, ne propose pas de checklist", () => {
    render(<RienASignaler luLe={luLe} maintenant={new Date(luLe)} langue="fr" />);
    expect(screen.queryByRole("link")).toBeNull();
  });
});
