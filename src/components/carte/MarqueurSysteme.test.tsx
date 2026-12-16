import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { MarqueurSysteme } from "./MarqueurSysteme";

const kyle: SystemeActif = {
  id: "al112026",
  emplacement: "AT1",
  nom: "Kyle",
  classification: "HU",
  ventKt: 120,
  pressionHpa: 948,
  latitude: 16.8,
  longitude: -58.2,
  avis: { numero: "14", emisLe: "2026-09-10T15:00:00.000Z" },
};

describe("MarqueurSysteme", () => {
  // Le contour rouge ou Lagon de la pastille n'a que 1,0 à 1,5:1 sur les terres : le liseré couleur
  // mer le détache des terres comme de la mer (3:1, US-15), comme les points de l'historique (#206).
  it("borde la pastille d'un liseré couleur mer, pour garder 3:1 sur les terres", () => {
    const { container } = render(<MarqueurSysteme systeme={kyle} />);

    expect(container.querySelector("[data-pastille]")).toHaveClass("ring-2", "ring-sea");
  });
});
