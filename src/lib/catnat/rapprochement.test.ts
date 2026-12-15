// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { PointHurdat2 } from "../hurdat2/parseur";
import { PERIODE_BILAN_CATNAT_ANS } from "../constantes";
import { debutBilan, jourLocal, liensCyclones, periodeLocale, recoupe } from "./rapprochement";

const ANTILLES = "America/Guadeloupe";

describe("jourLocal", () => {
  it("donne le jour civil dans le fuseau de l'île", () => {
    expect(jourLocal(new Date("2017-09-19T03:59:00Z"), ANTILLES)).toBe("2017-09-18");
    expect(jourLocal(new Date("2017-09-19T04:00:00Z"), ANTILLES)).toBe("2017-09-19");
  });
});

describe("periodeLocale", () => {
  it("va du premier jour local au dernier, toutes périodes confondues", () => {
    expect(
      periodeLocale(
        [
          { debut: new Date("2017-09-18T02:00:00Z"), fin: new Date("2017-09-18T20:00:00Z") },
          { debut: new Date("2017-09-19T10:00:00Z"), fin: new Date("2017-09-20T03:00:00Z") },
        ],
        ANTILLES,
      ),
    ).toEqual({ debut: "2017-09-17", fin: "2017-09-19" });
  });

  it("vaut null sans période", () => {
    expect(periodeLocale([], ANTILLES)).toBeNull();
  });
});

describe("recoupe", () => {
  const periode = { debut: "2017-09-17", fin: "2017-09-19" };
  it("vaut vrai si l'événement de l'arrêté a au moins un jour en commun avec la période", () => {
    expect(recoupe({ dateDebut: "2017-09-18", dateFin: "2017-09-19" }, periode)).toBe(true);
    expect(recoupe({ dateDebut: "2017-09-19", dateFin: "2017-09-25" }, periode)).toBe(true);
    expect(recoupe({ dateDebut: "2017-09-10", dateFin: "2017-09-17" }, periode)).toBe(true);
  });

  it("vaut faux sinon", () => {
    expect(recoupe({ dateDebut: "2017-09-20", dateFin: "2017-09-21" }, periode)).toBe(false);
    expect(recoupe({ dateDebut: "2017-09-15", dateFin: "2017-09-16" }, periode)).toBe(false);
  });
});

describe("liensCyclones", () => {
  const H = 3_600_000;
  const T0 = Date.UTC(2017, 8, 6, 0);
  const pt = (heures: number, lat: number, lon: number): PointHurdat2 => ({
    horodatage: new Date(T0 + heures * H),
    identifiant: null,
    statut: "HU",
    lat,
    lon,
    ventKt: 100,
    pressionMb: null,
  });
  /** Traverse la Guadeloupe d'est en ouest le 6 septembre 2017 (UTC) : dans le rayon les 5 et 6 septembre, heure locale. */
  const irma = { id: "AL112017", points: [pt(0, 16.24, -55.53), pt(12, 16.24, -67.53)] };
  /** Reste loin au nord des Antilles. */
  const lointaine = { id: "AL122017", points: [pt(0, 35, -55.53), pt(12, 35, -67.53)] };
  const arrete = (idGaspar: string, codeCommune: string, ileSlug: string, dateDebut: string, dateFin: string) => ({
    idGaspar,
    codeCommune,
    ileSlug,
    dateDebut,
    dateFin,
  });

  it("lie à un cyclone les arrêtés de l'île dont l'événement recoupe son passage, une fois par arrêté", () => {
    const liens = liensCyclones(
      [irma, lointaine],
      [
        arrete("INTE1724904A", "97101", "guadeloupe", "2017-09-05", "2017-09-07"),
        arrete("INTE1724904A", "97105", "guadeloupe", "2017-09-05", "2017-09-07"),
        arrete("INTE1730632A", "97120", "guadeloupe", "2017-09-18", "2017-09-19"),
      ],
    );
    expect(liens).toEqual([{ ileSlug: "guadeloupe", tempeteId: "AL112017", idGaspar: "INTE1724904A" }]);
  });

  it("ne lie un arrêté qu'aux cyclones passés près de sa propre île", () => {
    const liens = liensCyclones([irma], [arrete("INTE1724905A", "97209", "martinique", "2017-09-06", "2017-09-06")]);
    // À 180 km de la Martinique, la trajectoire est aussi dans son rayon ; la Guadeloupe n'a pas d'arrêté ici.
    expect(liens).toEqual([{ ileSlug: "martinique", tempeteId: "AL112017", idGaspar: "INTE1724905A" }]);
  });
});

describe("debutBilan", () => {
  it("remonte de PERIODE_BILAN_CATNAT_ANS ans depuis le jour local de l'île", () => {
    expect(PERIODE_BILAN_CATNAT_ANS).toBe(20);
    // 15 décembre, 2 h UTC : encore le 14 décembre aux Antilles.
    expect(debutBilan(new Date("2026-12-15T02:00:00Z"), ANTILLES)).toBe("2006-12-14");
    expect(debutBilan(new Date("2028-02-29T12:00:00Z"), ANTILLES)).toBe("2008-02-29");
  });
});
