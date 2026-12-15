import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { trouverIle } from "@/lib/iles";
import type { AlerteIle } from "@/lib/partage/ile";
import type { PhenomeneVigilance } from "@/lib/vigilance/phenomenes";
import { PhenomenesVigilance } from "./PhenomenesVigilance";

// US-30 : les phénomènes en cause sous l'en-tête de vigilance de l'île.
const guadeloupe = trouverIle("guadeloupe")!;
const dominique = trouverIle("dominique")!;
// Lundi 9 novembre 2026, 11 h aux Antilles.
const maintenant = new Date("2026-11-09T15:00:00Z");
const debut = "2026-11-09T13:00:00.000Z";

const phenomene = (p: PhenomeneVigilance["phenomene"], niveau: PhenomeneVigilance["niveau"]): PhenomeneVigilance => ({
  phenomene: p,
  niveau,
  chronologie: [{ niveau, debut }],
});
const vent: PhenomeneVigilance = {
  phenomene: "vent",
  niveau: "orange",
  chronologie: [
    { niveau: "jaune", debut },
    { niveau: "orange", debut: "2026-11-10T10:00:00.000Z" },
  ],
};
const meteoFrance = (phenomenes?: PhenomeneVigilance[]): AlerteIle => ({
  source: "meteo-france",
  etat: { etat: "ok", niveau: "orange", misAJour: "2026-11-09T14:00:00.000Z", phenomenes },
});

const afficher = (alerte: AlerteIle, langue: "fr" | "en" = "fr", ile = guadeloupe) =>
  render(<PhenomenesVigilance ile={ile} alerte={alerte} maintenant={maintenant} langue={langue} />);

describe("PhenomenesVigilance", () => {
  const alerte = meteoFrance([
    phenomene("pluie-orages", "jaune"),
    phenomene("cyclone", "vert"),
    vent,
    phenomene("vagues-submersion", "orange"),
  ]);

  it("liste les phénomènes au moins jaunes, du plus fort au plus faible, sans le vert", () => {
    afficher(alerte);
    const section = screen.getByRole("region", { name: "Phénomènes en vigilance" });
    const lignes = within(section).getAllByRole("listitem");
    expect(lignes.map((l) => within(l).getByRole("heading").textContent)).toEqual([
      "Vent",
      "Vagues et submersion",
      "Pluie et orages",
    ]);
    expect(within(section).queryByText("Cyclone")).toBeNull();
  });

  it("donne à chaque ligne une pastille qui écrit le niveau, et la chronologie en mots", () => {
    afficher(alerte);
    const [ligneVent] = screen.getAllByRole("listitem");
    const pastille = within(ligneVent!).getByText("Orange");
    expect(pastille.className).toContain("bg-vig-orange");
    expect(within(ligneVent!).getByText("Jaune depuis ce matin 9 h, orange à partir de demain 6 h")).toBeTruthy();
  });

  it("cite la source et l'heure de mise à jour de Météo-France", () => {
    afficher(alerte);
    const section = screen.getByRole("region", { name: "Phénomènes en vigilance" });
    expect(within(section).getByText(/^Source : Météo-France, mise à jour du .*10 h 00/)).toBeTruthy();
  });

  it("s'écrit en anglais", () => {
    afficher(alerte, "en");
    const section = screen.getByRole("region", { name: "Phenomena under vigilance" });
    const [ligneVent] = within(section).getAllByRole("listitem");
    expect(within(ligneVent!).getByRole("heading").textContent).toBe("Wind");
    expect(within(ligneVent!).getByText("Orange")).toBeTruthy();
    expect(within(ligneVent!).getByText("Yellow since 9 am this morning, orange from 6 am tomorrow")).toBeTruthy();
    expect(within(section).getByText(/^Source: Météo-France, updated/)).toBeTruthy();
  });

  it.each<[string, AlerteIle, typeof guadeloupe]>([
    ["tous les phénomènes sont verts", meteoFrance([phenomene("vent", "vert"), phenomene("cyclone", "vert")]), guadeloupe],
    ["aucun phénomène n'est connu", meteoFrance(), guadeloupe],
    ["la vigilance est indisponible", { source: "meteo-france", etat: { etat: "indisponible" } }, guadeloupe],
    ["l'île est suivie par le NHC", { source: "nhc", etat: { etat: "ok", luLe: "2026-11-09T14:00:00.000Z", alertes: [] } }, dominique],
  ])("n'apparaît pas quand %s", (_cas, alerteIle, ile) => {
    const { container } = afficher(alerteIle, "fr", ile);
    expect(container.innerHTML).toBe("");
  });
});
