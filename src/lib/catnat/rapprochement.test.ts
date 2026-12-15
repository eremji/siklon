// @vitest-environment node
import { describe, expect, it } from "vitest";
import { jourLocal, periodeLocale, recoupe } from "./rapprochement";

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
