// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { lecteurHoraire } from "./parseur";

// Extrait réel (colonnes utiles seulement) des données horaires de Météo-France pendant Irma.
const [ENTETE, ...LIGNES] = readFileSync(join(import.meta.dirname, "__fixtures__/irma-saint-barthelemy.csv"), "utf8")
  .trim()
  .split("\n");
const AERO = "97123005";
const METEO = "97123001";
const lire = lecteurHoraire(ENTETE, new Set([AERO, METEO]));
const releve = (poste: string, heure: string) =>
  lire(LIGNES.find((l) => l.startsWith(`${poste};`) && l.includes(`;${heure};`))!)!;

const COLONNES = ENTETE.split(";");
/** Ligne synthétique : seules les colonnes données sont remplies. */
const ligne = (valeurs: Record<string, string>) =>
  COLONNES.map((c) => ({ NUM_POSTE: METEO, AAAAMMJJHH: "1989091702", ...valeurs })[c] ?? "").join(";");

describe("lecteurHoraire", () => {
  it("convertit l'heure locale du fichier (UTC−4) en UTC", () => {
    expect(releve(METEO, "2017090604").horodatage).toEqual(new Date("2017-09-06T08:00:00Z"));
  });

  it("lit la rafale et la minute où elle a été mesurée", () => {
    expect(releve(METEO, "2017090604").rafale).toEqual({
      valeur: 53.5,
      horodatage: new Date("2017-09-06T07:33:00Z"),
      heureExacte: true,
    });
  });

  it("place la veille une rafale notée avant minuit sur la ligne de 0 h", () => {
    expect(releve(METEO, "2017090600").rafale?.horodatage).toEqual(new Date("2017-09-06T03:39:00Z"));
  });

  it("garde l'heure de la ligne, signalée comme approchée, quand la minute manque", () => {
    const attendu = { valeur: 54, horodatage: new Date("1989-09-17T06:00:00Z"), heureExacte: false };
    expect(lire(ligne({ FXI: "54.0", QFXI: "1" }))?.rafale).toEqual(attendu);
    // Minute hors de l'heure qui précède la ligne : incohérente, donc ignorée.
    expect(lire(ligne({ FXI: "54.0", QFXI: "1", HXI: "1530" }))?.rafale).toEqual(attendu);
  });

  it("retient le plus fort du vent moyen à l'heure ronde et du maximum de l'heure", () => {
    // À 5 h, l'anémomètre est cassé (FF = 0) mais a mesuré 35,2 m/s à 4 h 12.
    expect(releve(AERO, "2017090605").vent).toEqual({
      valeur: 35.2,
      horodatage: new Date("2017-09-06T08:12:00Z"),
      heureExacte: true,
    });
    expect(lire(ligne({ FF: "28", QFF: "1" }))?.vent).toEqual({
      valeur: 28,
      horodatage: new Date("1989-09-17T06:00:00Z"),
      heureExacte: true,
    });
  });

  it("retient la plus basse de la pression à l'heure ronde et du minimum de l'heure", () => {
    expect(releve(AERO, "2017090606").pression).toEqual({
      valeur: 917.4,
      horodatage: new Date("2017-09-06T10:00:00Z"),
      heureExacte: false,
    });
    expect(releve(AERO, "2017090604").pression).toMatchObject({ valeur: 978.8, heureExacte: true });
  });

  it("laisse vide ce qui n'a pas été mesuré, sans le remplacer par zéro", () => {
    expect(releve(METEO, "2017090605")).toMatchObject({ rafale: null, vent: null, pression: null });
    expect(releve(AERO, "2017090606")).toMatchObject({ rafale: null, vent: null });
  });

  it("écarte les valeurs douteuses (code qualité 2) et garde les codes 0, 1 et 9", () => {
    expect(lire(ligne({ FXI: "90", QFXI: "2" }))?.rafale).toBeNull();
    for (const code of ["0", "1", "9"]) expect(lire(ligne({ FXI: "40", QFXI: code }))?.rafale?.valeur).toBe(40);
  });

  it("ignore les autres postes et les lignes vides", () => {
    expect(lire(ligne({ NUM_POSTE: "97118001", FXI: "40", QFXI: "1" }))).toBeNull();
    expect(lire("")).toBeNull();
  });

  it("accepte les fins de ligne Windows", () => {
    expect(lecteurHoraire(`${ENTETE}\r`, new Set([METEO]))(`${LIGNES[5]}\r`)?.rafale?.valeur).toBe(53.5);
  });

  it("refuse un en-tête sans colonne attendue, une date ou une valeur illisible", () => {
    expect(() => lecteurHoraire("NUM_POSTE;AAAAMMJJHH;FF", new Set())).toThrow(/QFF/);
    expect(() => lire(ligne({ AAAAMMJJHH: "20170932" }))).toThrow(/date/);
    expect(() => lire(ligne({ FXI: "abc", QFXI: "1" }))).toThrow(/FXI/);
  });
});
