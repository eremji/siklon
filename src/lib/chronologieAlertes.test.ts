import { describe, expect, it } from "vitest";
import { chronologieParIle, formaterDuree } from "./chronologieAlertes";
import type { PeriodeAlerte } from "./db/historiqueAlertes";

const MAINTENANT = new Date("2027-09-12T12:00:00Z");

function periode(ile: string, source: PeriodeAlerte["source"], niveau: string, debut: string, fin: string | null): PeriodeAlerte {
  return { ile, source, niveau, systemeId: "al052027", debut, fin };
}

describe("chronologieParIle", () => {
  it("garde les niveaux Météo-France d'une île dans l'ordre, avec la durée de chaque niveau", () => {
    const chronologie = chronologieParIle(
      [
        periode("guadeloupe", "meteo-france", "jaune", "2027-09-10T12:00:00.000Z", "2027-09-10T18:00:00.000Z"),
        periode("guadeloupe", "meteo-france", "orange", "2027-09-10T18:00:00.000Z", null),
      ],
      MAINTENANT,
    );

    expect(chronologie).toEqual([
      {
        ile: expect.objectContaining({ slug: "guadeloupe" }),
        periodes: [
          { source: "meteo-france", niveau: "jaune", debut: "2027-09-10T12:00:00.000Z", fin: "2027-09-10T18:00:00.000Z", dureeMs: 6 * 3_600_000 },
          // En cours : durée jusqu'à maintenant.
          { source: "meteo-france", niveau: "orange", debut: "2027-09-10T18:00:00.000Z", fin: null, dureeMs: 42 * 3_600_000 },
        ],
      },
    ]);
  });

  it("range les îles dans l'ordre du référentiel et ignore une île inconnue", () => {
    const chronologie = chronologieParIle(
      [
        periode("dominique", "nhc", "TWA", "2027-09-10T09:00:00.000Z", null),
        periode("atlantide", "nhc", "TWA", "2027-09-10T09:00:00.000Z", null),
        periode("guadeloupe", "meteo-france", "jaune", "2027-09-10T12:00:00.000Z", null),
      ],
      MAINTENANT,
    );

    expect(chronologie.map(({ ile }) => ile.slug)).toEqual(["guadeloupe", "dominique"]);
  });

  it("NHC : à chaque instant, seule l'alerte la plus grave en cours est montrée", () => {
    const [{ periodes }] = chronologieParIle(
      [
        // Veille de tempête, puis veille d'ouragan qui la recouvre, puis avertissement de tempête seul.
        periode("dominique", "nhc", "TWA", "2027-09-10T09:00:00.000Z", "2027-09-11T09:00:00.000Z"),
        periode("dominique", "nhc", "HWA", "2027-09-10T15:00:00.000Z", "2027-09-11T03:00:00.000Z"),
        periode("dominique", "nhc", "TWR", "2027-09-11T09:00:00.000Z", null),
      ],
      MAINTENANT,
    );

    expect(periodes.map(({ niveau, debut, fin }) => [niveau, debut, fin])).toEqual([
      ["TWA", "2027-09-10T09:00:00.000Z", "2027-09-10T15:00:00.000Z"],
      ["HWA", "2027-09-10T15:00:00.000Z", "2027-09-11T03:00:00.000Z"],
      ["TWA", "2027-09-11T03:00:00.000Z", "2027-09-11T09:00:00.000Z"],
      ["TWR", "2027-09-11T09:00:00.000Z", null],
    ]);
  });

  it("NHC : une alerte moins grave recouverte de bout en bout n'apparaît pas, un trou sans alerte non plus", () => {
    const [{ periodes }] = chronologieParIle(
      [
        periode("dominique", "nhc", "HWR", "2027-09-10T09:00:00.000Z", "2027-09-10T21:00:00.000Z"),
        periode("dominique", "nhc", "TWR", "2027-09-10T12:00:00.000Z", "2027-09-10T18:00:00.000Z"),
        periode("dominique", "nhc", "HWR", "2027-09-11T09:00:00.000Z", "2027-09-11T12:00:00.000Z"),
      ],
      MAINTENANT,
    );

    expect(periodes.map(({ niveau, debut, fin, dureeMs }) => [niveau, debut, fin, dureeMs])).toEqual([
      ["HWR", "2027-09-10T09:00:00.000Z", "2027-09-10T21:00:00.000Z", 12 * 3_600_000],
      ["HWR", "2027-09-11T09:00:00.000Z", "2027-09-11T12:00:00.000Z", 3 * 3_600_000],
    ]);
  });

  it("NHC : une alerte close à son début (durée nulle) reste montrée", () => {
    const [{ periodes }] = chronologieParIle(
      [periode("dominique", "nhc", "TWA", "2027-09-10T09:00:00.000Z", "2027-09-10T09:00:00.000Z")],
      MAINTENANT,
    );

    expect(periodes).toEqual([
      { source: "nhc", niveau: "TWA", debut: "2027-09-10T09:00:00.000Z", fin: "2027-09-10T09:00:00.000Z", dureeMs: 0 },
    ]);
  });
});

describe("formaterDuree", () => {
  it.each([
    [0, "moins d'une minute", "less than a minute"],
    [45 * 60_000, "45 min", "45 min"],
    [6 * 3_600_000, "6 h", "6 hr"],
    [(6 * 60 + 30) * 60_000, "6 h 30 min", "6 hr 30 min"],
    [24 * 3_600_000, "1 jour", "1 day"],
    [(2 * 24 + 4) * 3_600_000 + 20 * 60_000, "2 jours 4 h", "2 days 4 hr"],
  ])("%d ms → « %s » / « %s »", (ms, fr, en) => {
    expect(formaterDuree(ms, "fr")).toBe(fr);
    expect(formaterDuree(ms, "en")).toBe(en);
  });
});
