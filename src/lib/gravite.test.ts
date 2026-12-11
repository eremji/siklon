import { describe, expect, it } from "vitest";
import { ileDeDepart, rangGravite } from "./gravite";
import { trouverIle } from "./iles";
import type { AlerteNhc } from "./nhc/alertes";
import type { AlerteIle } from "./partage/ile";
import type { Niveau } from "./vigilance/niveaux";

const mf = (niveau: Niveau): AlerteIle => ({
  source: "meteo-france",
  etat: { etat: "ok", niveau, misAJour: "2026-09-10T12:00:00Z" },
});
const nhc = (...codes: AlerteNhc["code"][]): AlerteIle => ({
  source: "nhc",
  etat: { etat: "ok", alertes: codes.map((code) => ({ code }) as AlerteNhc), luLe: "2026-09-10T12:00:00Z" },
});

describe("rangGravite", () => {
  it("range vigilances Météo-France et alertes NHC sur une seule échelle", () => {
    const ordre = [
      mf("violet"),
      mf("rouge"),
      nhc("HWR"),
      mf("orange"),
      nhc("TWR"),
      nhc("HWA"),
      mf("jaune"),
      nhc("TWA"),
      mf("vert"),
    ].map(rangGravite);

    expect(ordre).toEqual([...ordre].sort((a, b) => b - a));
    expect(new Set(ordre).size).toBe(ordre.length);
  });

  it("retient l'alerte NHC la plus grave de l'île", () => {
    expect(rangGravite(nhc("HWR", "TWA"))).toBe(rangGravite(nhc("HWR")));
  });

  it("met au plus bas une île sans alerte ou dont la source ne répond pas", () => {
    expect(rangGravite(mf("gris"))).toBe(rangGravite(mf("vert")));
    expect(rangGravite({ source: "meteo-france", etat: { etat: "indisponible" } })).toBe(rangGravite(mf("vert")));
    expect(rangGravite({ source: "nhc", etat: { etat: "indisponible", luLe: "" } })).toBe(rangGravite(nhc()));
  });
});

describe("ileDeDepart", () => {
  const guadeloupe = trouverIle("guadeloupe")!;
  const martinique = trouverIle("martinique")!;
  const saintMartin = trouverIle("saint-martin")!;
  const iles = [guadeloupe, martinique, saintMartin];
  // Système au large de Saint-Martin.
  const systemes = [{ id: "al09", latitude: 18.5, longitude: -62 }];

  it("prend l'île demandée quand elle est suivie", () => {
    const alertes = [mf("rouge"), mf("vert"), mf("vert")];
    expect(ileDeDepart({ iles, alertes, systemes, demandee: "martinique" })).toBe(martinique);
  });

  it("prend l'île demandée même si elle n'est pas suivie : on vient de sa page", () => {
    const alertes = [mf("jaune"), mf("orange"), mf("jaune")];
    expect(ileDeDepart({ iles, alertes, systemes, demandee: "barbade" })).toBe(trouverIle("barbade"));
    expect(ileDeDepart({ iles: [], alertes: [], systemes, demandee: "barbade" })).toBe(trouverIle("barbade"));
  });

  it("ignore une île demandée inconnue et prend la plus grave", () => {
    const alertes = [mf("jaune"), mf("orange"), mf("jaune")];
    expect(ileDeDepart({ iles, alertes, systemes, demandee: "atlantide" })).toBe(martinique);
  });

  it("à gravité égale, prend l'île la plus proche d'un système actif", () => {
    const alertes = [mf("orange"), mf("jaune"), mf("orange")];
    expect(ileDeDepart({ iles, alertes, systemes })).toBe(saintMartin);
  });

  it("sans système ni alerte, garde l'ordre de la liste", () => {
    const alertes = [mf("vert"), mf("vert"), mf("vert")];
    expect(ileDeDepart({ iles, alertes, systemes: [] })).toBe(guadeloupe);
  });

  it("ne choisit rien sans île suivie", () => {
    expect(ileDeDepart({ iles: [], alertes: [], systemes })).toBeUndefined();
  });
});
