import { describe, expect, it } from "vitest";
import type { AlerteIle } from "@/lib/partage/ile";
import type { Niveau } from "@/lib/vigilance/niveaux";
import { gestesEcranAction, ileEnAction } from "./ecranAction";

const luLe = "2026-12-07T14:00:00.000Z";
const vigilance = (niveau: Niveau): AlerteIle => ({ source: "meteo-france", etat: { etat: "ok", niveau, misAJour: luLe } });
const nhc = (code: "TWA" | "HWR" | null): AlerteIle => ({
  source: "nhc",
  etat: {
    etat: "ok",
    luLe,
    alertes: code ? [{ code, avis: { emisLe: luLe } }] : [],
  },
}) as unknown as AlerteIle;
const indisponible: AlerteIle = { source: "meteo-france", etat: { etat: "indisponible" } };

describe("île de l'écran d'action (US-26)", () => {
  it("aucune en dessous du rouge, ni quand la source est indisponible", () => {
    expect(ileEnAction([vigilance("vert"), vigilance("orange"), vigilance("gris"), nhc("TWA"), indisponible])).toBeNull();
  });

  it("l'île en vigilance rouge ou violette, ou sous avertissement NHC (liste rouge)", () => {
    expect(ileEnAction([vigilance("orange"), vigilance("rouge")])).toEqual({ rang: 1, etape: "rouge" });
    expect(ileEnAction([nhc(null), nhc("HWR")])).toEqual({ rang: 1, etape: "rouge" });
  });

  it("la plus grave d'abord : le violet avant le rouge, puis l'ordre de la liste", () => {
    expect(ileEnAction([vigilance("rouge"), vigilance("violet"), vigilance("violet")])).toEqual({ rang: 1, etape: "violet" });
    expect(ileEnAction([vigilance("rouge"), nhc("HWR")])).toEqual({ rang: 0, etape: "rouge" });
  });
});

describe("gestes de l'écran d'action", () => {
  it("les 3 premiers gestes de la liste, et le nombre de gestes de la liste", () => {
    const { premiers, total } = gestesEcranAction("rouge", "fr", []);
    expect(premiers.map(({ id }) => id)).toEqual(["rouge-consignes", "rouge-abri", "rouge-projectiles"]);
    expect(total).toBe(10);
  });

  it("sans les gestes masqués par l'utilisateur", () => {
    const { premiers, total } = gestesEcranAction("violet", "fr", ["violet-piece-sure"]);
    expect(premiers.map(({ id }) => id)).toEqual(["violet-rester-abri", "violet-oeil", "violet-telephone"]);
    expect(total).toBe(9);
  });
});
