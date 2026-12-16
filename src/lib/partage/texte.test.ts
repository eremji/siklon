import { describe, expect, it } from "vitest";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { trouverIle } from "@/lib/iles";
import actifs from "@/lib/nhc/__fixtures__/current-storms-actifs.json";
import points from "@/lib/nhc/__fixtures__/prevision-at1-points.json";
import { lirePositionsPrevues } from "@/lib/nhc/positions";
import { type SystemeActif, lireCurrentStorms } from "@/lib/nhc/systemes";
import type { AlerteIle } from "./ile";
import { partageSysteme } from "./texte";

const { systemes } = lireCurrentStorms(actifs);
const [kyle, leah] = systemes;
// Deux heures après l'avis n° 14 de Kyle (15 h 00 UTC, 11 h 00 aux Antilles).
const MAINTENANT = new Date("2026-09-10T17:00:00.000Z");

describe("partageSysteme (US-21)", () => {
  it("résume un ouragan avec sa catégorie, ses vents, son déplacement, sa source et l'heure de l'avis", () => {
    expect(partageSysteme(kyle, "fr", MAINTENANT)).toEqual({
      titre: "Ouragan Kyle · Siklon",
      texte:
        "Partagé le 10 septembre à 13 h 00 (heure des Antilles françaises). " +
        "Ouragan Kyle (cat. 4) : vents maximaux de 220 km/h, se déplace vers l'ouest-nord-ouest à 19 km/h. " +
        "Source : NHC, avis n° 14 du 10 septembre à 11 h 00 (heure des Antilles françaises).",
    });
  });

  it("existe en anglais", () => {
    expect(partageSysteme(kyle, "en", MAINTENANT)).toEqual({
      titre: "Hurricane Kyle · Siklon",
      texte:
        "Shared 10 September at 1:00 pm (Atlantic Standard Time, UTC−4). " +
        "Hurricane Kyle (cat. 4): maximum sustained winds 220 km/h, moving toward the west-northwest at 19 km/h. " +
        "Source: NHC, advisory 14 issued 10 September at 11:00 am (Atlantic Standard Time, UTC−4).",
    });
  });

  it("n'écrit pas de catégorie hors ouragan", () => {
    expect(partageSysteme(leah, "fr", MAINTENANT).texte).toMatch(
      /^Partagé le [^.]+\. Tempête tropicale Leah : vents maximaux de 85 km\/h, se déplace vers l'ouest à 24 km\/h\. Source : NHC, avis n° 3 /,
    );
  });

  it("dit stationnaire quand le système ne se déplace pas", () => {
    const immobile: SystemeActif = { ...kyle, deplacement: { directionDeg: 0, vitesseMph: 0 } };
    expect(partageSysteme(immobile, "fr", MAINTENANT).texte).toContain("vents maximaux de 220 km/h, stationnaire.");
    expect(partageSysteme(immobile, "en", MAINTENANT).texte).toContain("winds 220 km/h, stationary.");
  });

  it("n'invente pas de déplacement quand le NHC n'en donne pas", () => {
    const sansDeplacement: SystemeActif = { ...kyle, deplacement: undefined };
    expect(partageSysteme(sansDeplacement, "fr", MAINTENANT).texte).toMatch(
      /^Partagé le [^.]+\. Ouragan Kyle \(cat\. 4\) : vents maximaux de 220 km\/h\. Source : NHC/,
    );
  });

  it("signale un avis de plus de 6 h, comme la fiche", () => {
    const tard = new Date("2026-09-10T21:01:00.000Z");
    expect(partageSysteme(kyle, "fr", tard).texte).toMatch(
      /\(heure des Antilles françaises\)\. Données possiblement obsolètes : aucun nouvel avis du NHC depuis plus de 6 h\.$/,
    );
    expect(partageSysteme(kyle, "fr", MAINTENANT).texte).not.toContain("obsolètes");
  });

  it("garde la donnée d'une mise à jour NHC en échec, avec l'heure de la dernière lecture réussie (US-11)", () => {
    const luLe = "2026-09-10T16:00:00.000Z";
    expect(partageSysteme(kyle, "fr", MAINTENANT, luLe).texte).toBe(
      "Partagé le 10 septembre à 13 h 00 (heure des Antilles françaises). " +
        "Ouragan Kyle (cat. 4) : vents maximaux de 220 km/h, se déplace vers l'ouest-nord-ouest à 19 km/h. " +
        "Source : NHC, avis n° 14 du 10 septembre à 11 h 00 (heure des Antilles françaises). " +
        "Dernière donnée NHC lue le 10 septembre à 12 h 00 (heure des Antilles françaises) : la mise à jour a échoué.",
    );
    expect(partageSysteme(kyle, "en", MAINTENANT, luLe).texte).toMatch(
      /\(Atlantic Standard Time, UTC−4\)\. Last NHC data read 10 September at 12:00 pm \(Atlantic Standard Time, UTC−4\): the update failed\.$/,
    );
    expect(partageSysteme(kyle, "fr", MAINTENANT, null).texte).not.toContain("échoué");
  });

  it("date chaque partage, pour qu'il ne soit pas lu plus tard comme actuel", () => {
    expect(partageSysteme(kyle, "fr", MAINTENANT).texte).toMatch(
      /^Partagé le 10 septembre à 13 h 00 \(heure des Antilles françaises\)\. Ouragan Kyle /,
    );
    expect(partageSysteme(kyle, "en", MAINTENANT).texte).toMatch(
      /^Shared 10 September at 1:00 pm \(Atlantic Standard Time, UTC−4\)\. Hurricane Kyle /,
    );
  });
});

// US-27 (#200), livraison 2 : une phrase par île suivie, de la plus menacée à la moins menacée,
// avec l'heure et la distance absolues du passage (estimation Siklon), puis la source datée des niveaux.
describe("partageSysteme pour les îles suivies (US-27)", () => {
  const positions = { [kyle.id]: lirePositionsPrevues(points, "AT1")! };
  const misAJour = "2026-09-10T13:00:00.000Z";
  const mf = (niveau: "vert" | "jaune" | "orange"): AlerteIle => ({ source: "meteo-france", etat: { etat: "ok", niveau, misAJour } });
  const guadeloupe = trouverIle("guadeloupe")!;
  const saintMartin = trouverIle("saint-martin")!;
  const martinique = trouverIle("martinique")!;
  const iles = [
    { ile: guadeloupe, alerte: mf("jaune") },
    { ile: martinique, alerte: mf("vert") },
    { ile: saintMartin, alerte: mf("orange") },
  ];

  it("ajoute une phrase par île, classée par gravité, avec l'heure absolue du passage et la source des niveaux", () => {
    const { texte } = partageSysteme(kyle, "fr", MAINTENANT, null, { iles, positions });
    expect(texte).toMatch(/^Partagé le 10 septembre à 13 h 00 \(heure des Antilles françaises\)\. Ouragan Kyle /);
    expect(texte.slice(texte.indexOf("Source : NHC, avis n° 14"))).toBe(
      "Source : NHC, avis n° 14 du 10 septembre à 11 h 00 (heure des Antilles françaises). " +
        "Saint-Martin, vigilance orange : au plus près le 11 septembre vers 17 h, à environ 60 km de Marigot (estimation Siklon). " +
        "Guadeloupe, vigilance jaune : au plus près le 11 septembre vers 3 h, à environ 180 km de Pointe-à-Pitre (estimation Siklon). " +
        `Martinique, vigilance verte : Kyle ne doit pas passer à moins de ${RADIUS_WATCH_KM} km de Fort-de-France d'ici 5 jours (estimation Siklon). ` +
        "Source : Météo-France, mise à jour du 10 septembre à 09 h 00 (heure des Antilles françaises).",
    );
    expect(texte.match(/Météo-France/g)).toHaveLength(1);
  });

  it("dit d'une île hors du rayon de surveillance que le système ne doit pas s'en approcher", () => {
    const { texte } = partageSysteme(kyle, "fr", MAINTENANT, null, { iles: [{ ile: martinique, alerte: mf("vert") }], positions });
    expect(texte).toContain(
      `Martinique, vigilance verte : Kyle ne doit pas passer à moins de ${RADIUS_WATCH_KM} km de Fort-de-France d'ici 5 jours (estimation Siklon).`,
    );
  });

  it("dit d'un passage déjà atteint qu'il est passé, sans délai relatif", () => {
    const apres = new Date("2026-09-14T12:00:00.000Z");
    const { texte } = partageSysteme(kyle, "fr", apres, null, { iles: [{ ile: saintMartin, alerte: mf("orange") }], positions });
    expect(texte).toContain(
      "Saint-Martin, vigilance orange : au plus près le 11 septembre vers 17 h, à environ 60 km de Marigot, heure estimée déjà atteinte (estimation Siklon).",
    );
  });

  it("existe en anglais, avec le terme d'origine de Météo-France", () => {
    const { texte } = partageSysteme(kyle, "en", MAINTENANT, null, { iles: [{ ile: saintMartin, alerte: mf("orange") }], positions });
    expect(texte).toMatch(
      /\. Saint Martin, Orange vigilance \(Vigilance orange · Préparez-vous\): closest approach on 11 September around 5 pm, about 60 km from Marigot \(Siklon estimate\)\. Source: Météo-France, updated 10 September at 9:00 am \(Atlantic Standard Time, UTC−4\)\.$/,
    );
  });

  it("donne l'avertissement NHC d'une île sans vigilance Météo-France, avec son terme d'origine", () => {
    const avertissement: AlerteIle = {
      source: "nhc",
      etat: { etat: "ok", luLe: misAJour, alertes: [{ code: "HWR", systeme: { id: kyle.id, nom: "Kyle" }, avis: { numero: "14", emisLe: kyle.avis.emisLe } }] },
    } as AlerteIle;
    const { texte } = partageSysteme(kyle, "fr", MAINTENANT, null, { iles: [{ ile: trouverIle("dominique")!, alerte: avertissement }], positions });
    expect(texte).toMatch(/ Dominique, avertissement d'ouragan \(Hurricane Warning\) : (au plus près|Kyle ne doit pas)/);
    expect(texte).toMatch(/Source : NHC, données lues le 10 septembre à 09 h 00 \(heure des Antilles françaises\)\.$/);
  });

  it("ne change rien sans île suivie", () => {
    expect(partageSysteme(kyle, "fr", MAINTENANT, null, { iles: [], positions })).toEqual(partageSysteme(kyle, "fr", MAINTENANT));
  });
});
