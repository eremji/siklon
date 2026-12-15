import { describe, expect, it } from "vitest";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { trouverIle } from "@/lib/iles";
import type { EvenementNiveau, EvenementRayon } from "./evenements";
import { contenuNotification } from "./textes";

const BASE = "https://siklon.example";
const guadeloupe = trouverIle("guadeloupe")!;
const martinique = trouverIle("martinique")!;
const portoRico = trouverIle("porto-rico")!;

const RAYON: EvenementRayon = {
  type: "entree-rayon",
  cle: "rayon:guadeloupe:al052026",
  ile: guadeloupe,
  systeme: { id: "al052026", nom: "Kyle", classification: "HU", ventKt: 100 },
  passage: { heure: "2026-09-12T06:10:00.000Z", distanceKm: 183 },
  avis: { numero: "12", emisLe: "2026-09-10T15:00:00.000Z", url: "https://www.nhc.noaa.gov/text/MIATCPAT1.shtml" },
};

function niveau(ile: EvenementNiveau["ile"], precedent: EvenementNiveau["precedent"], nouveau: EvenementNiveau["niveau"]) {
  return {
    type: "changement-niveau",
    cle: `niveau:${ile.slug}:${nouveau}:2026-09-10T16:00:00Z`,
    ile,
    precedent,
    niveau: nouveau,
    misAJour: "2026-09-10T16:00:00Z",
  } satisfies EvenementNiveau;
}

describe("entrée dans le rayon de menace", () => {
  const contenu = contenuNotification(RAYON, BASE, "fr");

  it("nomme l'île, le système et le rayon (RADIUS_WATCH_KM) dans le titre", () => {
    expect(contenu.langue).toBe("fr");
    expect(contenu.titre).toBe(`Guadeloupe : Ouragan de catégorie 3 Kyle à moins de ${RADIUS_WATCH_KM} km`);
  });

  it("dit d'abord que c'est le moment de se préparer, puis le passage estimé par Siklon et l'avis NHC utilisé", () => {
    expect(contenu.corps).toBe(
      [
        "C'est le moment de se préparer : pour un cyclone de taille moyenne, cette alerte arrive avant les vents de tempête.",
        "Au plus près : 12 septembre vers 2 h, à environ 180 km.",
        "Estimation Siklon d'après l'avis NHC n° 12 du 10 septembre à 11 h 00.",
      ].join(" "),
    );
  });

  it("renvoie vers la fiche du système en français et l'avis officiel", () => {
    expect(contenu.lien).toBe("https://siklon.example/fr/systemes/al052026");
    expect(contenu.source).toEqual({ nom: "NHC", url: "https://www.nhc.noaa.gov/text/MIATCPAT1.shtml" });
  });

  it("renvoie vers le site du NHC quand l'avis n'a pas d'adresse", () => {
    const { source } = contenuNotification({ ...RAYON, avis: { numero: "12", emisLe: RAYON.avis.emisLe } }, BASE, "fr");
    expect(source).toEqual({ nom: "NHC", url: "https://www.nhc.noaa.gov/" });
  });
});

describe("changement de vigilance Météo-France", () => {
  it("donne le nouveau niveau, sa consigne et l'heure de mise à jour", () => {
    const contenu = contenuNotification(niveau(guadeloupe, "jaune", "orange"), BASE, "fr");

    expect(contenu.titre).toBe("Guadeloupe : Vigilance orange");
    expect(contenu.corps).toBe(
      "Préparez-vous. Météo-France passe l'île de la vigilance jaune à la vigilance orange. Mise à jour du 10 septembre à 12 h 00.",
    );
  });

  it("annonce la fin de la vigilance", () => {
    expect(contenuNotification(niveau(guadeloupe, "orange", "vert"), BASE, "fr").corps).toMatch(
      /^Pas de vigilance\. Météo-France passe l'île de la vigilance orange à la vigilance verte\./,
    );
  });

  it("renvoie vers la page d'alerte de l'île et la page Météo-France correspondante", () => {
    const contenu = contenuNotification(niveau(martinique, "vert", "jaune"), BASE, "fr");

    expect(contenu.lien).toBe("https://siklon.example/fr/iles/martinique/alerte");
    expect(contenu.source).toEqual({ nom: "Météo-France", url: "https://meteofrance.mq/fr/vigilance" });
  });
});

describe("changement de veille ou d'avertissement NHC", () => {
  it("donne le type d'alerte, son terme d'origine et ce qu'il annonce", () => {
    const contenu = contenuNotification(niveau(portoRico, "TWA", "HWR"), BASE, "fr");

    expect(contenu.titre).toBe("Porto Rico : Avertissement d'ouragan (Hurricane Warning)");
    expect(contenu.corps).toBe(
      "Avertissement d'ouragan (Hurricane Warning) du NHC pour l'île : conditions attendues. Avis du 10 septembre à 12 h 00.",
    );
  });

  it("dit qu'une veille annonce des conditions possibles", () => {
    expect(contenuNotification(niveau(portoRico, "aucune", "TWA"), BASE, "fr").corps).toContain(
      "Veille de tempête tropicale (Tropical Storm Watch) du NHC pour l'île : conditions possibles.",
    );
  });

  it("annonce la fin des veilles et avertissements", () => {
    const contenu = contenuNotification(niveau(portoRico, "HWR", "aucune"), BASE, "fr");

    expect(contenu.titre).toBe("Porto Rico : fin des veilles et avertissements");
    expect(contenu.corps).toBe("Plus aucune veille ni aucun avertissement du NHC pour l'île. Lu le 10 septembre à 12 h 00.");
  });

  it("renvoie vers la page d'alerte de l'île et le site du NHC", () => {
    const contenu = contenuNotification(niveau(portoRico, "aucune", "TWA"), BASE, "fr");

    expect(contenu.lien).toBe("https://siklon.example/fr/iles/porto-rico/alerte");
    expect(contenu.source).toEqual({ nom: "NHC", url: "https://www.nhc.noaa.gov/" });
  });
});

describe("en anglais (langue du compte)", () => {
  const dominique = trouverIle("dominique")!;

  it("rédige l'entrée dans le rayon avec le nom anglais de l'île et des formats anglais", () => {
    const contenu = contenuNotification({ ...RAYON, cle: "rayon:dominique:al052026", ile: dominique }, BASE, "en");

    expect(contenu.langue).toBe("en");
    expect(contenu.titre).toBe(`Dominica: Category 3 hurricane Kyle within ${RADIUS_WATCH_KM} km`);
    expect(contenu.corps).toBe(
      [
        "Now is the time to get prepared: for an average-sized cyclone, this alert comes before tropical-storm-force winds.",
        "Closest approach: 12 September around 2 am, about 180 km away.",
        "Siklon estimate based on NHC advisory 12 issued 10 September at 11:00 am.",
      ].join(" "),
    );
    expect(contenu.lien).toBe("https://siklon.example/en/systemes/al052026");
    expect(contenu.source).toEqual({ nom: "NHC", url: "https://www.nhc.noaa.gov/text/MIATCPAT1.shtml" });
  });

  it("traduit la vigilance en gardant le terme d'origine de Météo-France", () => {
    const contenu = contenuNotification(niveau(guadeloupe, "jaune", "orange"), BASE, "en");

    expect(contenu.titre).toBe("Guadeloupe: Orange vigilance (Vigilance orange)");
    expect(contenu.corps).toBe(
      "Get prepared (Préparez-vous). Météo-France has moved the island from yellow vigilance to orange vigilance. Updated 10 September at 12:00 pm.",
    );
    expect(contenu.lien).toBe("https://siklon.example/en/iles/guadeloupe/alerte");
    expect(contenu.source).toEqual({ nom: "Météo-France", url: "https://meteofrance.gp/fr/vigilance/guadeloupe" });
  });

  it("annonce la fin de la vigilance", () => {
    const contenu = contenuNotification(niveau(guadeloupe, "orange", "vert"), BASE, "en");

    expect(contenu.titre).toBe("Guadeloupe: Green vigilance (Vigilance verte)");
    expect(contenu.corps).toMatch(/^No vigilance \(Pas de vigilance\)\. Météo-France has moved the island from orange vigilance to green vigilance\./);
  });

  it("donne le terme d'origine seul pour un avertissement ou une veille du NHC", () => {
    const avertissement = contenuNotification(niveau(portoRico, "TWA", "HWR"), BASE, "en");
    expect(avertissement.titre).toBe("Puerto Rico: Hurricane Warning");
    expect(avertissement.corps).toBe(
      "Hurricane Warning from the NHC for the island: conditions expected. Advisory issued 10 September at 12:00 pm.",
    );
    expect(avertissement.lien).toBe("https://siklon.example/en/iles/porto-rico/alerte");

    expect(contenuNotification(niveau(portoRico, "aucune", "TWA"), BASE, "en").corps).toBe(
      "Tropical Storm Watch from the NHC for the island: conditions possible. Advisory issued 10 September at 12:00 pm.",
    );
  });

  it("annonce la fin des veilles et avertissements", () => {
    const contenu = contenuNotification(niveau(portoRico, "HWR", "aucune"), BASE, "en");

    expect(contenu.titre).toBe("Puerto Rico: watches and warnings discontinued");
    expect(contenu.corps).toBe(
      "No NHC watch or warning remains in effect for the island. Read 10 September at 12:00 pm.",
    );
  });
});
