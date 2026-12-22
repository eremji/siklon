import { describe, expect, it } from "vitest";
import type { Niveau } from "./niveaux";
import { phenomenesEnVigilance } from "./ordrePhenomenes";
import type { Phenomene, PhenomeneVigilance } from "./phenomenes";

const p = (phenomene: Phenomene, niveau: Niveau): PhenomeneVigilance => ({
  phenomene,
  niveau,
  chronologie: [{ niveau, debut: "2026-12-16T20:00:00.000Z" }],
});

describe("phénomènes en vigilance, dans l'ordre de l'US-30", () => {
  it("écarte les verts et trie du plus fort au plus faible, le gris en dernier", () => {
    const recus = [p("vent", "gris"), p("pluie-orages", "jaune"), p("vagues-submersion", "vert"), p("cyclone", "rouge")];

    expect(phenomenesEnVigilance(recus).map((x) => x.phenomene)).toEqual(["cyclone", "pluie-orages", "vent"]);
  });

  it("à niveau égal : cyclone, vent, pluie et orages, vagues et submersion", () => {
    const recus = [p("vagues-submersion", "jaune"), p("pluie-orages", "jaune"), p("vent", "jaune"), p("cyclone", "jaune")];

    expect(phenomenesEnVigilance(recus).map((x) => x.phenomene)).toEqual(["cyclone", "vent", "pluie-orages", "vagues-submersion"]);
  });
});
