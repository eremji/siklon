// @vitest-environment node
import { describe, expect, it } from "vitest";
import { placerEtiquettes } from "./etiquettes";

const cadre = { largeur: 600, hauteur: 400 };
const demande = (id: string, x: number, y: number) => ({ id, x, y, largeur: 100, hauteur: 20 });

describe("placerEtiquettes", () => {
  it("écrit le nom en haut à droite de son point quand la place est libre", () => {
    const placees = placerEtiquettes([demande("a", 100, 100)], cadre);
    expect(placees.get("a")).toEqual({ x: 108, y: 92, ancre: "start" });
  });

  it("passe à gauche du point près du bord droit, en haut d'abord", () => {
    const placees = placerEtiquettes([demande("a", 560, 100)], cadre);
    expect(placees.get("a")).toEqual({ x: 552, y: 92, ancre: "end" });
  });

  it("passe sous le point près du bord haut", () => {
    const placees = placerEtiquettes([demande("a", 100, 10)], cadre);
    expect(placees.get("a")).toEqual({ x: 108, y: 38, ancre: "start" });
  });

  it("essaie les trois autres positions avant d'omettre un nom qui en chevaucherait un autre", () => {
    const demandes = ["a", "b", "c", "d", "e"].map((id) => demande(id, 300, 200));
    const placees = placerEtiquettes(demandes, cadre);
    expect([...placees.keys()]).toEqual(["a", "b", "c", "d"]);
    expect(new Set([...placees.values()].map((p) => `${p.x},${p.y}`)).size).toBe(4);
    expect(placees.has("e")).toBe(false);
  });

  it("place les noms dans l'ordre reçu : le premier a la priorité", () => {
    const placees = placerEtiquettes([demande("fort", 300, 200), demande("faible", 305, 202)], cadre);
    expect(placees.get("fort")).toEqual({ x: 308, y: 192, ancre: "start" });
    expect(placees.get("faible")).not.toEqual({ x: 313, y: 194, ancre: "start" });
  });
});
