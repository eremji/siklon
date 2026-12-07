// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { TempeteHurdat2 } from "../hurdat2/parseur";
import { parserBdeck } from "./bdeck";
import type { SaisonProvisoire } from "./bdecks";
import { bilansDesSaisons } from "./bilans";

const fixture = (nom: string) => parserBdeck(readFileSync(new URL(`./__fixtures__/${nom}`, import.meta.url), "utf8"))!;

function provisoire(annee: number, tempetes: TempeteHurdat2[]): SaisonProvisoire {
  return { annee, tempetes, rejetes: 0, misAJourLe: "2026-10-22T20:36:57.000Z", luLe: "2026-12-07T15:00:00.000Z" };
}

// Saison HURDAT2 2025 : une seule tempête, la fixture Isaias renommée.
const isaias = fixture("bal092026.dat");
const saison2025 = [{ ...isaias, id: "AL092025", annee: 2025, nom: "MELISSA" }];

function sources(derniereAnneeHurdat2: number | null) {
  return {
    derniereAnneeHurdat2,
    lireHurdat2: vi.fn(async (annee: number) => (annee === 2025 ? saison2025 : [])),
    lireProvisoire: vi.fn(async (annee: number) =>
      provisoire(annee, annee === 2026 ? ["bal042026.dat", "bal092026.dat"].map(fixture) : []),
    ),
  };
}

describe("bilansDesSaisons", () => {
  it("lit dans HURDAT2 une saison importée, et dans les b-decks une saison plus récente", async () => {
    const s = sources(2025);
    const bilans = await bilansDesSaisons(new Date("2026-12-07T15:00:00Z"), s);
    expect(bilans.map((b) => b.saison)).toEqual([
      { annee: 2026, enCours: false },
      { annee: 2025, enCours: false },
    ]);
    expect(bilans[0]).toMatchObject({
      etat: "ok",
      source: { type: "provisoire", misAJourLe: "2026-10-22T20:36:57.000Z", luLe: "2026-12-07T15:00:00.000Z" },
      bilan: { annee: 2026, tempetesNommees: 2, ouragans: 1 },
    });
    expect(bilans[1]).toMatchObject({ etat: "ok", source: { type: "hurdat2" }, bilan: { tempetesNommees: 1 } });
    expect(s.lireProvisoire).toHaveBeenCalledTimes(1);
    expect(s.lireHurdat2).toHaveBeenCalledWith(2025);
  });

  it("lit les deux saisons dans les b-decks quand l'import HURDAT2 est inconnu", async () => {
    const s = sources(null);
    const bilans = await bilansDesSaisons(new Date("2026-12-07T15:00:00Z"), s);
    expect(bilans.map((b) => b.etat === "ok" && b.source.type)).toEqual(["provisoire", "provisoire"]);
    expect(s.lireHurdat2).not.toHaveBeenCalled();
  });

  it("garde l'autre bilan quand une source ne répond pas", async () => {
    const s = sources(2025);
    s.lireProvisoire.mockRejectedValue(new Error("HTTP 503"));
    const bilans = await bilansDesSaisons(new Date("2026-12-07T15:00:00Z"), s);
    expect(bilans.map((b) => b.etat)).toEqual(["indisponible", "ok"]);
  });

  it("ouvre la saison avant le 1er juin si une tempête nommée s'est déjà formée", async () => {
    const s = sources(2025);
    s.lireProvisoire.mockImplementation(async (annee) => provisoire(annee, annee === 2027 ? [fixture("bal102026.dat")] : []));
    const bilans = await bilansDesSaisons(new Date("2027-05-20T15:00:00Z"), s);
    expect(bilans.map((b) => b.saison)).toEqual([
      { annee: 2027, enCours: true },
      { annee: 2026, enCours: false },
    ]);
  });

  it("garde la saison précédente avant le 1er juin sans tempête nommée", async () => {
    const s = sources(2025);
    const bilans = await bilansDesSaisons(new Date("2027-05-20T15:00:00Z"), s);
    expect(bilans[0].saison).toEqual({ annee: 2026, enCours: false });
  });
});
