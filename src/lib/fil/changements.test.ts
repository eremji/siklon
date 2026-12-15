// US-29 (#202) : le fil de ce qui a changé, tiré de l'historique des alertes (US-09).
import { describe, expect, it } from "vitest";
import type { PeriodeAlerte } from "../db/historiqueAlertes";
import type { EvenementSysteme } from "../db/evenementsSystemes";
import { changementsDepuisPeriodes, changementsDuFil, filtrerChangements, filtreDepuisRecherche, systemesDuFil } from "./changements";

const mf = (ile: string, niveau: string, debut: string, fin: string | null): PeriodeAlerte => ({
  ile,
  source: "meteo-france",
  niveau,
  systemeId: "al112026",
  debut,
  fin,
});
const nhc = (ile: string, niveau: string, debut: string, fin: string | null): PeriodeAlerte => ({
  ile,
  source: "nhc",
  niveau,
  systemeId: "al112026",
  debut,
  fin,
});

describe("changementsDepuisPeriodes", () => {
  it("sans période, aucun changement", () => {
    expect(changementsDepuisPeriodes([])).toEqual([]);
  });

  it("une vigilance en cours : un seul changement, à son début", () => {
    expect(changementsDepuisPeriodes([mf("guadeloupe", "orange", "2026-12-04T10:00:00.000Z", null)])).toEqual([
      {
        id: "guadeloupe meteo-france orange debut 2026-12-04T10:00:00.000Z",
        ile: "guadeloupe",
        source: "meteo-france",
        sorte: "debut",
        niveau: "orange",
        systemeId: "al112026",
        heure: "2026-12-04T10:00:00.000Z",
      },
    ]);
  });

  it("un changement de niveau Météo-France tient en une ligne : la fin du jaune n'est pas répétée", () => {
    const changements = changementsDepuisPeriodes([
      mf("guadeloupe", "jaune", "2026-12-04T04:00:00.000Z", "2026-12-04T10:00:00.000Z"),
      mf("guadeloupe", "orange", "2026-12-04T10:00:00.000Z", null),
    ]);
    expect(changements.map(({ sorte, niveau, heure }) => [sorte, niveau, heure])).toEqual([
      ["debut", "orange", "2026-12-04T10:00:00.000Z"],
      ["debut", "jaune", "2026-12-04T04:00:00.000Z"],
    ]);
  });

  it("une vigilance close sans niveau suivant (retour au vert) : sa fin est un changement", () => {
    const changements = changementsDepuisPeriodes([mf("guadeloupe", "orange", "2026-12-04T10:00:00.000Z", "2026-12-05T08:00:00.000Z")]);
    expect(changements.map(({ sorte, niveau, heure }) => [sorte, niveau, heure])).toEqual([
      ["fin", "orange", "2026-12-05T08:00:00.000Z"],
      ["debut", "orange", "2026-12-04T10:00:00.000Z"],
    ]);
  });

  it("une alerte close à son début garde ses deux lignes", () => {
    const changements = changementsDepuisPeriodes([nhc("dominique", "TWA", "2026-12-04T01:00:00.000Z", "2026-12-04T01:00:00.000Z")]);
    expect(changements.map(({ sorte }) => sorte)).toEqual(["debut", "fin"]);
  });

  it("alertes NHC : chaque veille ou avertissement a son début et sa fin, même s'ils se recouvrent", () => {
    const changements = changementsDepuisPeriodes([
      nhc("dominique", "TWA", "2026-12-04T01:00:00.000Z", "2026-12-04T13:00:00.000Z"),
      nhc("dominique", "HWA", "2026-12-04T04:00:00.000Z", "2026-12-04T10:00:00.000Z"),
    ]);
    expect(changements.map(({ sorte, niveau, heure }) => [sorte, niveau, heure])).toEqual([
      ["fin", "TWA", "2026-12-04T13:00:00.000Z"],
      ["fin", "HWA", "2026-12-04T10:00:00.000Z"],
      ["debut", "HWA", "2026-12-04T04:00:00.000Z"],
      ["debut", "TWA", "2026-12-04T01:00:00.000Z"],
    ]);
  });

  it("la fin d'une période d'une autre île ou d'une autre source n'est pas masquée", () => {
    const changements = changementsDepuisPeriodes([
      mf("guadeloupe", "jaune", "2026-12-04T04:00:00.000Z", "2026-12-04T10:00:00.000Z"),
      mf("martinique", "orange", "2026-12-04T10:00:00.000Z", null),
      nhc("guadeloupe", "TWA", "2026-12-04T10:00:00.000Z", null),
    ]);
    expect(changements.map(({ ile, source, sorte, niveau }) => [ile, source, sorte, niveau])).toEqual([
      ["guadeloupe", "meteo-france", "fin", "jaune"],
      ["martinique", "meteo-france", "debut", "orange"],
      ["guadeloupe", "nhc", "debut", "TWA"],
      ["guadeloupe", "meteo-france", "debut", "jaune"],
    ]);
  });

  it("du plus récent au plus ancien, quel que soit l'ordre des îles", () => {
    const changements = changementsDepuisPeriodes([
      mf("guadeloupe", "jaune", "2026-12-01T04:00:00.000Z", null),
      mf("martinique", "jaune", "2026-12-03T04:00:00.000Z", null),
      nhc("dominique", "TWA", "2026-12-02T04:00:00.000Z", null),
    ]);
    expect(changements.map(({ ile }) => ile)).toEqual(["martinique", "dominique", "guadeloupe"]);
  });
});

describe("filtrerChangements", () => {
  const changements = changementsDepuisPeriodes([
    mf("guadeloupe", "orange", "2026-12-04T10:00:00.000Z", null),
    nhc("dominique", "HWA", "2026-12-04T09:00:00.000Z", null),
    { ...nhc("dominique", "TWA", "2026-12-03T09:00:00.000Z", "2026-12-03T21:00:00.000Z"), systemeId: "al102026" },
    { ...mf("martinique", "jaune", "2026-12-02T09:00:00.000Z", null), systemeId: null },
  ]);
  const ids = (liste: { id: string }[]) => liste.map(({ id }) => id);

  it("filtrer les changements par île ou par système", () => {
    expect(filtrerChangements(changements, { sorte: "tout" })).toEqual(changements);
    expect(ids(filtrerChangements(changements, { sorte: "ile", ile: "dominique" }))).toEqual([
      "dominique nhc HWA debut 2026-12-04T09:00:00.000Z",
      "dominique nhc TWA fin 2026-12-03T21:00:00.000Z",
      "dominique nhc TWA debut 2026-12-03T09:00:00.000Z",
    ]);
    expect(ids(filtrerChangements(changements, { sorte: "systeme", systemeId: "al112026" }))).toEqual([
      "guadeloupe meteo-france orange debut 2026-12-04T10:00:00.000Z",
      "dominique nhc HWA debut 2026-12-04T09:00:00.000Z",
    ]);
  });

  it("une île ou un système sans changement : liste vide", () => {
    expect(filtrerChangements(changements, { sorte: "ile", ile: "barbade" })).toEqual([]);
    expect(filtrerChangements(changements, { sorte: "systeme", systemeId: "al012026" })).toEqual([]);
  });

  it("les systèmes du fil, sans doublon, du plus récent au plus ancien ; les changements sans système n'en donnent pas", () => {
    expect(systemesDuFil(changements)).toEqual(["al112026", "al102026"]);
    expect(systemesDuFil([])).toEqual([]);
  });
});

describe("filtreDepuisRecherche", () => {
  const iles = ["guadeloupe", "dominique"];
  const systemes = ["al112026"];

  it("sans paramètre : tout", () => {
    expect(filtreDepuisRecherche({}, iles, systemes)).toEqual({ sorte: "tout" });
  });

  it("une île suivie ou un système du fil", () => {
    expect(filtreDepuisRecherche({ ile: "dominique" }, iles, systemes)).toEqual({ sorte: "ile", ile: "dominique" });
    expect(filtreDepuisRecherche({ systeme: "al112026" }, iles, systemes)).toEqual({ sorte: "systeme", systemeId: "al112026" });
  });

  it("une île non suivie, un système absent du fil ou un paramètre répété : tout, jamais une liste vide trompeuse", () => {
    expect(filtreDepuisRecherche({ ile: "barbade" }, iles, systemes)).toEqual({ sorte: "tout" });
    expect(filtreDepuisRecherche({ systeme: "al012026" }, iles, systemes)).toEqual({ sorte: "tout" });
    expect(filtreDepuisRecherche({ ile: ["guadeloupe", "dominique"] }, iles, systemes)).toEqual({ sorte: "tout" });
  });
});

// Livraison 3 : changements de catégorie annoncés par le NHC et estimations Siklon (entrée et sortie du rayon).
const evenement = (
  sorte: EvenementSysteme["sorte"],
  stade: string,
  avisNumero: string,
  heure: string,
): EvenementSysteme => ({ ile: "guadeloupe", systemeId: "al112026", nom: "Kyle", sorte, stade, avisNumero, heure });

describe("changementsDuFil", () => {
  it("un changement de catégorie produit une ligne de source NHC, à l'heure de l'avis", () => {
    expect(changementsDuFil([], [evenement("categorie", "HU2", "15", "2026-12-04T15:00:00.000Z")])).toEqual([
      {
        id: "guadeloupe al112026 categorie 15",
        ile: "guadeloupe",
        source: "nhc",
        sorte: "categorie",
        niveau: "HU2",
        systemeId: "al112026",
        nom: "Kyle",
        avis: "15",
        heure: "2026-12-04T15:00:00.000Z",
      },
    ]);
  });

  it("l'entrée et la sortie du rayon sont des estimations Siklon, distinctes des sources officielles", () => {
    const changements = changementsDuFil(
      [],
      [
        evenement("entree-rayon", "TS", "12", "2026-12-03T21:00:00.000Z"),
        evenement("sortie-rayon", "HU1", "18", "2026-12-05T21:00:00.000Z"),
      ],
    );
    expect(changements.map(({ source, sorte, avis }) => [source, sorte, avis])).toEqual([
      ["siklon", "sortie-rayon", "18"],
      ["siklon", "entree-rayon", "12"],
    ]);
  });

  it("mêle périodes d'alerte et événements des systèmes, du plus récent au plus ancien", () => {
    const changements = changementsDuFil(
      [nhc("guadeloupe", "HWA", "2026-12-04T09:00:00.000Z", null)],
      [
        evenement("entree-rayon", "TS", "12", "2026-12-03T21:00:00.000Z"),
        evenement("categorie", "HU1", "14", "2026-12-04T15:00:00.000Z"),
      ],
    );
    expect(changements.map(({ sorte }) => sorte)).toEqual(["categorie", "debut", "entree-rayon"]);
  });

  it("le filtre d'un système garde ses changements de catégorie et ses estimations", () => {
    const changements = changementsDuFil(
      [],
      [evenement("categorie", "HU1", "14", "2026-12-04T15:00:00.000Z"), { ...evenement("entree-rayon", "TS", "3", "2026-12-04T12:00:00.000Z"), systemeId: "al122026" }],
    );
    expect(filtrerChangements(changements, { sorte: "systeme", systemeId: "al112026" }).map(({ sorte }) => sorte)).toEqual(["categorie"]);
    expect(systemesDuFil(changements)).toEqual(["al112026", "al122026"]);
  });
});
