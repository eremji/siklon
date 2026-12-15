import { describe, expect, it } from "vitest";
import type { Langue } from "@/lib/langues";
import { chronologieEnMots } from "./chronologieEnMots";
import type { EtapeVigilance } from "./phenomenes";

// Heure des Antilles = UTC − 4. Lundi 9 novembre 2026, 11 h aux Antilles.
const FUSEAU = "America/Guadeloupe";
const LUNDI_11H = new Date("2026-11-09T15:00:00Z");

// Vent du bulletin fabriqué : jaune lundi 9 h, orange mardi 6 h, vert mardi 18 h (heure des Antilles).
const VENT: EtapeVigilance[] = [
  { niveau: "jaune", debut: "2026-11-09T13:00:00.000Z" },
  { niveau: "orange", debut: "2026-11-10T10:00:00.000Z" },
  { niveau: "vert", debut: "2026-11-10T22:00:00.000Z" },
];

const enMots = (chronologie: EtapeVigilance[], maintenant: Date, langue: Langue = "fr") =>
  chronologieEnMots(chronologie, maintenant, FUSEAU, langue);

describe("chronologieEnMots", () => {
  it.each<[Langue, string]>([
    ["fr", "Jaune depuis ce matin 9 h, orange à partir de demain 6 h, vert à partir de demain 18 h"],
    ["en", "Yellow since 9 am this morning, orange from 6 am tomorrow, green from 6 pm tomorrow"],
  ])("dit l'étape en cours puis les étapes à venir (%s)", (langue, phrase) => {
    expect(enMots(VENT, LUNDI_11H, langue)).toBe(phrase);
  });

  it("ne dit plus les étapes passées avant l'étape en cours", () => {
    const mardi8h = new Date("2026-11-10T12:00:00Z");
    expect(enMots(VENT, mardi8h)).toBe("Orange depuis ce matin 6 h, vert à partir de ce soir 18 h");
  });

  it.each<[Langue, string]>([
    ["fr", "Jaune à partir de ce soir 22 h"],
    ["en", "Yellow from 10 pm this evening"],
  ])("ne dit pas une étape verte en cours suivie d'une vigilance (%s)", (langue, phrase) => {
    const pluie: EtapeVigilance[] = [
      { niveau: "vert", debut: "2026-11-09T13:00:00.000Z" },
      { niveau: "jaune", debut: "2026-11-10T02:00:00.000Z" },
    ];
    expect(enMots(pluie, LUNDI_11H, langue)).toBe(phrase);
  });

  it("fusionne deux étapes de même niveau qui se suivent", () => {
    const etapes: EtapeVigilance[] = [
      { niveau: "orange", debut: "2026-11-09T13:00:00.000Z" },
      { niveau: "orange", debut: "2026-11-10T10:00:00.000Z" },
    ];
    expect(enMots(etapes, LUNDI_11H)).toBe("Orange depuis ce matin 9 h");
  });

  it("dit une vigilance entièrement à venir", () => {
    expect(enMots([{ niveau: "jaune", debut: "2026-11-10T10:00:00.000Z" }], LUNDI_11H)).toBe(
      "Jaune à partir de demain 6 h",
    );
  });

  it.each<[string, string, string, Langue, string]>([
    ["cet après-midi", "2026-11-09T20:00:00Z", "2026-11-09T19:30:00.000Z", "fr", "Rouge depuis cet après-midi 15 h 30"],
    ["cette nuit", "2026-11-09T15:00:00Z", "2026-11-09T07:00:00.000Z", "fr", "Rouge depuis cette nuit 3 h"],
    ["hier", "2026-11-10T15:00:00Z", "2026-11-09T22:00:00.000Z", "fr", "Rouge depuis hier 18 h"],
    ["hier (en)", "2026-11-10T15:00:00Z", "2026-11-09T22:00:00.000Z", "en", "Red since 6 pm yesterday"],
    ["un jour de la semaine", "2026-11-11T15:00:00Z", "2026-11-09T13:00:00.000Z", "fr", "Rouge depuis lundi 9 h"],
    ["un jour de la semaine (en)", "2026-11-11T15:00:00Z", "2026-11-09T13:00:00.000Z", "en", "Red since 9 am Monday"],
    ["midi et minuit (en)", "2026-11-09T15:00:00Z", "2026-11-09T04:00:00.000Z", "en", "Red since 12 am today"],
    ["une date au-delà d'une semaine", "2026-12-15T15:00:00Z", "2026-11-09T13:30:00.000Z", "fr", "Rouge depuis le 9 novembre 9 h 30"],
    ["une date à venir", "2026-11-09T15:00:00Z", "2026-11-20T10:00:00.000Z", "fr", "Rouge à partir du 20 novembre 6 h"],
    ["une date à venir (en)", "2026-11-09T15:00:00Z", "2026-11-20T10:00:00.000Z", "en", "Red from 6 am on 20 November"],
    ["une date au-delà d'une semaine (en)", "2026-12-15T15:00:00Z", "2026-11-09T13:30:00.000Z", "en", "Red since 9:30 am on 9 November"],
  ])("écrit le moment : %s", (_cas, maintenant, debut, langue, phrase) => {
    expect(enMots([{ niveau: "rouge", debut }], new Date(maintenant), langue)).toBe(phrase);
  });
});
