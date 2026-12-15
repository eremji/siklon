import { describe, expect, it } from "vitest";
import { ileDeDepart, ordreDesIles, rangGravite } from "./gravite";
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

describe("ordreDesIles (US-27)", () => {
  const guadeloupe = trouverIle("guadeloupe")!;
  const martinique = trouverIle("martinique")!;
  const dominique = trouverIle("dominique")!;
  const saintMartin = trouverIle("saint-martin")!;
  const position = (lat: number, lon: number, h: number) => ({
    echeanceH: h,
    valideLe: new Date(Date.parse("2026-09-10T12:00:00Z") + h * 3_600_000).toISOString(),
    lat,
    lon,
  });
  // Système qui file vers le nord-ouest en passant juste à l'est de la Guadeloupe, plus loin de la Martinique.
  const positions = {
    al09: { avis: { numero: "12", emisLe: "2026-09-10T12:00:00Z" }, positions: [position(14.5, -59.5, 0), position(17.5, -61, 24)] },
  };
  const systemes = [{ id: "al09" }];
  const ordre = (entrees: { ile: typeof guadeloupe; alerte: AlerteIle }[]) =>
    ordreDesIles(entrees, systemes, positions).map(({ ile }) => ile.slug);

  it("suit l'échelle Siklon : violet, rouge, avertissement d'ouragan, orange, avertissement de tempête, veille d'ouragan, jaune, veille de tempête, rien", () => {
    const echelle: AlerteIle[] = [mf("vert"), nhc("TWA"), mf("jaune"), nhc("HWA"), nhc("TWR"), mf("orange"), nhc("HWR"), mf("rouge"), mf("violet")];
    const entrees = echelle.map((alerte, rang) => ({ ile: guadeloupe, alerte, rang }));
    expect(ordreDesIles(entrees, [], {}).map(({ rang }) => rang)).toEqual([8, 7, 6, 5, 4, 3, 2, 1, 0]);
  });

  it("à gravité égale, met d'abord l'île où le système passe au plus près", () => {
    expect(ordre([{ ile: martinique, alerte: mf("orange") }, { ile: guadeloupe, alerte: mf("orange") }])).toEqual(["guadeloupe", "martinique"]);
  });

  it("à gravité égale, met après une île hors du rayon de surveillance, puis garde l'ordre de la liste", () => {
    expect(
      ordre([
        { ile: saintMartin, alerte: mf("jaune") },
        { ile: dominique, alerte: nhc("TWA") },
        { ile: martinique, alerte: mf("jaune") },
        { ile: guadeloupe, alerte: mf("vert") },
      ]),
    ).toEqual(["martinique", "saint-martin", "dominique", "guadeloupe"]);
  });

  it("ne réordonne pas des îles de même gravité sans système", () => {
    expect(ordreDesIles([{ ile: martinique, alerte: mf("vert") }, { ile: guadeloupe, alerte: mf("vert") }], [], {}).map(({ ile }) => ile.slug)).toEqual([
      "martinique",
      "guadeloupe",
    ]);
  });
});
