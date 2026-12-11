import { describe, expect, it } from "vitest";
import { directionEnMots, distanceEnMots, distanceMaxEnMots, heureExacte, momentEnMots } from "./enMots";

const FUSEAU = "America/Guadeloupe";
// Heure des Antilles (UTC-4) → ISO en UTC. Le 10 septembre 2026 est un jeudi.
const local = (jour: number, heure: number, minute = 0) =>
  new Date(Date.UTC(2026, 8, jour, heure + 4, minute)).toISOString();
const JEUDI_13H = new Date(local(10, 13));

describe("momentEnMots", () => {
  it.each([
    [local(10, 16), "cet après-midi", "this afternoon"],
    [local(10, 20), "ce soir", "this evening"],
    [local(11, 3, 15), "cette nuit", "tonight"],
    [local(11, 9), "demain matin", "tomorrow morning"],
    [local(11, 15), "demain après-midi", "tomorrow afternoon"],
    [local(11, 21), "demain soir", "tomorrow evening"],
    [local(12, 2), "dans la nuit de vendredi à samedi", "Friday night"],
    [local(12, 9), "samedi matin", "Saturday morning"],
    [local(12, 20), "samedi soir", "Saturday evening"],
  ])("jeudi 13 h, heure des Antilles : %s se dit « %s » (« %s »)", (heure, fr, en) => {
    expect(momentEnMots(heure, JEUDI_13H, FUSEAU, "fr")).toBe(fr);
    expect(momentEnMots(heure, JEUDI_13H, FUSEAU, "en")).toBe(en);
  });

  it("dit « ce matin » le matin même", () => {
    expect(momentEnMots(local(10, 11), new Date(local(10, 7)), FUSEAU, "fr")).toBe("ce matin");
  });

  it("en pleine nuit, la nuit en cours est « cette nuit » et le jour qui suit est aujourd'hui", () => {
    const vendredi3h = new Date(local(11, 3));

    expect(momentEnMots(local(11, 5), vendredi3h, FUSEAU, "fr")).toBe("cette nuit");
    expect(momentEnMots(local(11, 9), vendredi3h, FUSEAU, "fr")).toBe("ce matin");
    expect(momentEnMots(local(12, 9), vendredi3h, FUSEAU, "fr")).toBe("demain matin");
    expect(momentEnMots(local(12, 2), vendredi3h, FUSEAU, "fr")).toBe("dans la nuit de vendredi à samedi");
  });
});

describe("distances et direction", () => {
  it.each([
    [181, "autour de 200 km", "about 200 km"],
    [110, "autour de 100 km", "about 100 km"],
    [55, "autour de 50 km", "about 50 km"],
    [30, "moins de 50 km", "less than 50 km"],
  ])("%d km se dit « %s »", (km, fr, en) => {
    expect(distanceEnMots(km, "fr")).toBe(fr);
    expect(distanceEnMots(km, "en")).toBe(en);
  });

  it.each([
    [249, "moins de 250 km", "less than 250 km"],
    [251, "moins de 300 km", "less than 300 km"],
    [10, "moins de 50 km", "less than 50 km"],
  ])("la distance du moment, %d km, est arrondie au-dessus : « %s »", (km, fr, en) => {
    expect(distanceMaxEnMots(km, "fr")).toBe(fr);
    expect(distanceMaxEnMots(km, "en")).toBe(en);
  });

  it.each([
    ["nord", "au nord", "to the north"],
    ["nord-est", "au nord-est", "to the northeast"],
    ["est", "à l'est", "to the east"],
    ["sud-ouest", "au sud-ouest", "to the southwest"],
    ["ouest", "à l'ouest", "to the west"],
  ] as const)("direction %s : « %s »", (direction, fr, en) => {
    expect(directionEnMots(direction, "fr")).toBe(fr);
    expect(directionEnMots(direction, "en")).toBe(en);
  });
});

describe("heureExacte", () => {
  it("donne le jour, la date et l'heure arrondie, heure des Antilles", () => {
    expect(heureExacte(local(11, 3, 15), FUSEAU, "fr")).toBe("vendredi 11 sept. vers 3 h");
    expect(heureExacte(local(11, 3, 15), FUSEAU, "en")).toBe("Friday 11 Sept around 3 am");
  });
});
