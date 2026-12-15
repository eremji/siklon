import { afterEach, describe, expect, it, vi } from "vitest";
import { PHENOMENES_VIGILANCE } from "@/lib/constantes";
import { lirePhenomenes } from "./phenomenes";

const HEURE = "2026-11-09T13:00:00Z";

/** Un phénomène du flux CDPV85, modifiable champ par champ. */
function item(champs: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    phenomenon_id: 1,
    phenomenon_max_color_id: 3,
    timelaps_items: [{ color_id: 3, begin_time: HEURE }],
    ...champs,
  };
}

describe("PHENOMENES_VIGILANCE", () => {
  it("reprend les identifiants des phénomènes aux Antilles (SPEC.md)", () => {
    expect(PHENOMENES_VIGILANCE).toEqual({ 1: "vent", 2: "pluie-orages", 9: "vagues-submersion", 10: "cyclone" });
  });
});

describe("lirePhenomenes", () => {
  afterEach(() => vi.restoreAllMocks());

  it("lit le phénomène, son niveau maximal et sa chronologie, triée par heure de début", () => {
    const phenomenes = lirePhenomenes([
      item({
        timelaps_items: [
          { color_id: 3, begin_time: "2026-11-10T10:00:00Z" },
          { color_id: 2, begin_time: HEURE },
        ],
      }),
    ]);
    expect(phenomenes).toEqual([
      {
        phenomene: "vent",
        niveau: "orange",
        chronologie: [
          { niveau: "jaune", debut: "2026-11-09T13:00:00.000Z" },
          { niveau: "orange", debut: "2026-11-10T10:00:00.000Z" },
        ],
      },
    ]);
  });

  it.each([0, -1])("lit le code %i comme « pas de vigilance » (vert), sans erreur", (code) => {
    const [phenomene] = lirePhenomenes([
      item({ phenomenon_id: 9, phenomenon_max_color_id: code, timelaps_items: [{ color_id: code, begin_time: HEURE }] }),
    ]);
    expect(phenomene).toEqual({
      phenomene: "vagues-submersion",
      niveau: "vert",
      chronologie: [{ niveau: "vert", debut: "2026-11-09T13:00:00.000Z" }],
    });
  });

  it.each<[string, Record<string, unknown>]>([
    ["un phénomène inconnu", { phenomenon_id: 99 }],
    ["un identifiant en texte", { phenomenon_id: "1" }],
    ["un niveau maximal inconnu", { phenomenon_max_color_id: 7 }],
    ["un niveau maximal en texte", { phenomenon_max_color_id: "3" }],
    ["un niveau maximal absent", { phenomenon_max_color_id: undefined }],
    ["une chronologie absente", { timelaps_items: undefined }],
    ["une chronologie vide", { timelaps_items: [] }],
    ["une étape qui n'est pas un objet", { timelaps_items: [3] }],
    ["une étape au code inconnu", { timelaps_items: [{ color_id: 7, begin_time: HEURE }] }],
    ["une étape au code non entier", { timelaps_items: [{ color_id: 1.5, begin_time: HEURE }] }],
    ["une heure de début illisible", { timelaps_items: [{ color_id: 3, begin_time: "demain" }] }],
    ["une heure de début impossible", { timelaps_items: [{ color_id: 3, begin_time: "2026-13-45T09:42:00Z" }] }],
  ])("écarte ce phénomène seul quand il a %s", (_cas, champs) => {
    const journal = vi.spyOn(console, "warn").mockImplementation(() => {});
    const phenomenes = lirePhenomenes([item(champs), item({ phenomenon_id: 2 })]);
    expect(phenomenes.map((p) => p.phenomene)).toEqual(["pluie-orages"]);
    expect(journal).toHaveBeenCalledOnce();
  });

  it("garde le premier d'un phénomène en double", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const phenomenes = lirePhenomenes([item(), item({ phenomenon_max_color_id: 2 })]);
    expect(phenomenes).toHaveLength(1);
    expect(phenomenes[0]!.niveau).toBe("orange");
  });

  it.each([undefined, null, {}, "vent"])("renvoie une liste vide pour une liste de phénomènes %j", (items) => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(lirePhenomenes(items)).toEqual([]);
  });
});
