import { describe, expect, it } from "vitest";
import type { AlerteNhc } from "@/lib/nhc/alertes";
import { consigneIle } from "./consigneIle";

const MIS_A_JOUR = "2026-09-10T14:00:00Z";

function alerte(code: AlerteNhc["code"]): AlerteNhc {
  return {
    code,
    systeme: { id: "al112026", nom: "Kirk", classification: "HU", ventKt: 90 },
    avis: { numero: "12", emisLe: MIS_A_JOUR },
  };
}

// US-24 (#197) : le bloc de l'accueil donne le niveau en toutes lettres, la consigne en une phrase,
// la source et l'heure, dans la couleur de la vigilance ; isobares seulement en dessous du rouge.
describe("consigneIle", () => {
  it("vigilance orange : niveau, consigne en une phrase, source Météo-France et heure", () => {
    const consigne = consigneIle({ source: "meteo-france", etat: { etat: "ok", niveau: "orange", misAJour: MIS_A_JOUR } }, "fr");
    expect(consigne).toMatchObject({
      couleur: "bg-vig-orange text-on-vig-clair",
      niveau: "Vigilance orange",
      consigne: "Préparez-vous.",
      isobares: true,
      echec: null,
    });
    expect(consigne.source).toMatch(/^Source : Météo-France, mise à jour du 10 septembre à 10 h 00/);
  });

  it.each(["rouge", "violet"] as const)("vigilance %s : écran d'action, sans isobares", (niveau) => {
    expect(consigneIle({ source: "meteo-france", etat: { etat: "ok", niveau, misAJour: MIS_A_JOUR } }, "fr").isobares).toBe(false);
  });

  it.each(["vert", "jaune", "gris"] as const)("vigilance %s : isobares", (niveau) => {
    expect(consigneIle({ source: "meteo-france", etat: { etat: "ok", niveau, misAJour: MIS_A_JOUR } }, "fr").isobares).toBe(true);
  });

  it("vigilance verte : couleur des en-têtes et « Pas de vigilance. »", () => {
    expect(consigneIle({ source: "meteo-france", etat: { etat: "ok", niveau: "vert", misAJour: MIS_A_JOUR } }, "fr")).toMatchObject({
      couleur: "bg-header text-header-foreground",
      niveau: "Vigilance verte",
      consigne: "Pas de vigilance.",
    });
  });

  it("garde le terme d'origine de Météo-France en anglais", () => {
    expect(consigneIle({ source: "meteo-france", etat: { etat: "ok", niveau: "orange", misAJour: MIS_A_JOUR } }, "en")).toMatchObject({
      niveau: "Orange vigilance",
      origine: "(Vigilance orange · Préparez-vous)",
      consigne: "Get prepared.",
    });
  });

  it("dit quand la mise à jour Météo-France a échoué", () => {
    const consigne = consigneIle(
      { source: "meteo-france", etat: { etat: "ok", niveau: "jaune", misAJour: MIS_A_JOUR, echecLe: "2026-09-10T15:00:00Z" } },
      "fr",
    );
    expect(consigne.echec).toMatch(/^La mise à jour de la vigilance Météo-France a échoué/);
  });

  it("vigilance indisponible : le dit, sans couleur de vigilance, et renvoie aux autorités", () => {
    expect(consigneIle({ source: "meteo-france", etat: { etat: "indisponible" } }, "fr")).toMatchObject({
      couleur: "bg-header text-header-foreground",
      niveau: "Niveau de vigilance indisponible",
      consigne: "Suivez les consignes des autorités.",
      source: "Source : Météo-France.",
    });
  });

  it("veille NHC : conditions possibles, préparez-vous, avec isobares", () => {
    const consigne = consigneIle({ source: "nhc", etat: { etat: "ok", alertes: [alerte("HWA")], luLe: MIS_A_JOUR } }, "fr");
    expect(consigne).toMatchObject({
      couleur: "bg-nhc-hwa text-on-vig-clair",
      niveau: "Veille d'ouragan",
      origine: "(Hurricane Watch)",
      consigne: "Conditions possibles : préparez-vous.",
      isobares: true,
    });
    expect(consigne.source).toMatch(/^Source : NHC, données lues le /);
  });

  // US-27 (#200) : pas de vigilance Météo-France pour ces îles, la consigne renvoie à leurs autorités.
  it("avertissement NHC : conditions attendues, consignes des autorités de l'île, sans isobares", () => {
    expect(consigneIle({ source: "nhc", etat: { etat: "ok", alertes: [alerte("TWR"), alerte("TWA")], luLe: MIS_A_JOUR } }, "fr", "Dominique")).toMatchObject({
      couleur: "bg-nhc-twr text-on-vig-fonce",
      niveau: "Avertissement de tempête tropicale",
      consigne: "Conditions attendues : suivez les consignes des autorités de Dominique.",
      isobares: false,
    });
  });

  it("avertissement NHC en anglais", () => {
    expect(consigneIle({ source: "nhc", etat: { etat: "ok", alertes: [alerte("HWR")], luLe: MIS_A_JOUR } }, "en", "Dominica")).toMatchObject({
      niveau: "Hurricane Warning",
      origine: null,
      consigne: "Conditions expected: follow the instructions of the authorities of Dominica.",
    });
  });

  it("île NHC sans veille ni avertissement : couleur des en-têtes", () => {
    expect(consigneIle({ source: "nhc", etat: { etat: "ok", alertes: [], luLe: MIS_A_JOUR } }, "fr")).toMatchObject({
      couleur: "bg-header text-header-foreground",
      niveau: "Aucune veille ni aucun avertissement",
      consigne: "Pas d'alerte en cours.",
      isobares: true,
    });
  });

  it("NHC indisponible : le dit avec l'heure de la dernière lecture", () => {
    const consigne = consigneIle({ source: "nhc", etat: { etat: "indisponible", luLe: MIS_A_JOUR } }, "fr");
    expect(consigne).toMatchObject({
      niveau: "Veilles et avertissements NHC indisponibles",
      consigne: "Suivez les consignes des autorités.",
    });
    expect(consigne.source).toMatch(/^Source : NHC, données lues le /);
  });
});
