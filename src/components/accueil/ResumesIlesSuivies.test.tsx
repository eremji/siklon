import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const suivies = vi.hoisted(() => ({ slugs: [] as string[] }));
const lectures = vi.hoisted(() => ({ vigilance: vi.fn(), alertes: vi.fn() }));
const luLe = "2026-09-10T16:00:00.000Z";

vi.mock("next/root-params", () => ({ langue: async () => "fr" }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/lib/accueil/ilesSuiviesCourantes", async () => {
  const { trouverIle } = await import("@/lib/iles");
  return { ilesSuiviesCourantes: async () => suivies.slugs.map((slug) => trouverIle(slug)!) };
});
vi.mock("@/lib/vigilance/source", () => ({ vigilanceAffichee: lectures.vigilance }));
vi.mock("@/lib/nhc/lecture", () => ({
  fluxNhc: async () => ({ etat: "ok", systemes: [], rejetes: 0, luLe }),
  positionsNhc: async () => ({}),
  alertesNhc: lectures.alertes,
}));

import { ResumesIlesSuivies } from "./ResumesIlesSuivies";

describe("ResumesIlesSuivies (US-14)", () => {
  beforeEach(() => {
    suivies.slugs = [];
    lectures.vigilance.mockReset().mockResolvedValue({ etat: "ok", niveau: "jaune", misAJour: luLe });
    lectures.alertes.mockReset().mockResolvedValue({ etat: "ok", alertes: [], luLe });
  });

  it("n'affiche rien pour un visiteur sans île suivie", async () => {
    const { container } = render(await ResumesIlesSuivies());
    expect(container).toBeEmptyDOMElement();
  });

  it("résume chaque île suivie : vigilance Météo-France ou alertes NHC, puis menaces", async () => {
    suivies.slugs = ["guadeloupe", "dominique"];
    render(await ResumesIlesSuivies());

    const guadeloupe = screen.getByRole("region", { name: "Guadeloupe" });
    expect(within(guadeloupe).getByText("Vigilance jaune")).toBeInTheDocument();
    expect(lectures.vigilance).toHaveBeenCalledWith("CDPV85TFFR");

    const dominique = screen.getByRole("region", { name: "Dominique" });
    expect(within(dominique).getByText("Aucune veille ni aucun avertissement")).toBeInTheDocument();
    expect(lectures.alertes).toHaveBeenCalledWith(null, expect.objectContaining({ slug: "dominique" }));
    expect(within(dominique).getByText("Aucun système ne menace Dominique pour le moment.")).toBeInTheDocument();
  });
});
