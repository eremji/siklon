// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { parserBdeck } from "./bdeck";
import { tempeteProvisoire } from "./fiche";

const dolly = parserBdeck(readFileSync(new URL("./__fixtures__/bal042026.dat", import.meta.url), "utf8"))!;
const saison = { annee: 2026, tempetes: [dolly], rejetes: 0, misAJourLe: "2026-08-31T12:42:28.000Z", luLe: "2026-12-07T15:00:00.000Z" };

describe("tempeteProvisoire", () => {
  it("trouve dans les b-decks un système d'une saison absente de HURDAT2", async () => {
    const lire = vi.fn(async () => saison);
    expect(await tempeteProvisoire("AL042026", 2025, lire)).toEqual({
      tempete: { id: "AL042026", nom: "DOLLY", annee: 2026, points: dolly.points },
      misAJourLe: "2026-08-31T12:42:28.000Z",
    });
    expect(lire).toHaveBeenCalledWith(2026);
  });

  it("ne lit pas les b-decks pour une saison déjà dans HURDAT2", async () => {
    const lire = vi.fn(async () => saison);
    expect(await tempeteProvisoire("AL042025", 2025, lire)).toBeNull();
    expect(lire).not.toHaveBeenCalled();
  });

  it("donne null pour un système inconnu des b-decks", async () => {
    expect(await tempeteProvisoire("AL152026", null, async () => saison)).toBeNull();
  });
});
