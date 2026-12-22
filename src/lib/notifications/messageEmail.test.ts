// Contenu de l'e-mail d'alerte (US-35) : sujet, aperçu, bandeau, phénomènes, heure avec fuseau, texte brut.
import { describe, expect, it } from "vitest";
import { trouverIle } from "../iles";
import type { Langue } from "../langues";
import { JETONS_CLAIR as C } from "../pwa/jetons";
import type { Niveau } from "../vigilance/niveaux";
import type { Phenomene, PhenomeneVigilance } from "../vigilance/phenomenes";
import type { Evenement, EvenementNiveau, EvenementRayon, NiveauAlerte } from "./evenements";
import { messageEmailAlerte } from "./messageEmail";

const BASE = "https://siklon.exemple";
const HEURE = "2026-12-16T20:42:00.000Z";
const MAINTENANT = new Date("2026-12-16T20:51:00.000Z");

const p = (phenomene: Phenomene, niveau: Niveau): PhenomeneVigilance => ({
  phenomene,
  niveau,
  chronologie: [{ niveau, debut: HEURE }],
});

function changement(slug: string, precedent: NiveauAlerte, niveau: NiveauAlerte, phenomenes?: PhenomeneVigilance[]): EvenementNiveau {
  const ile = trouverIle(slug)!;
  return { type: "changement-niveau", cle: `niveau:${slug}:${niveau}:${HEURE}`, ile, precedent, niveau, misAJour: HEURE, phenomenes };
}

const RAYON: EvenementRayon = {
  type: "entree-rayon",
  cle: "rayon:guadeloupe:al052026",
  ile: trouverIle("guadeloupe")!,
  systeme: { id: "al052026", nom: "Kyle", classification: "HU", ventKt: 100 },
  passage: { heure: "2026-12-18T06:10:00.000Z", distanceKm: 183 },
  avis: { numero: "12", emisLe: "2026-12-16T15:00:00.000Z", url: "https://www.nhc.noaa.gov/text/MIATCPAT1.shtml" },
};

const ORANGE = changement("guadeloupe", "jaune", "orange", [
  p("vagues-submersion", "vert"),
  p("pluie-orages", "jaune"),
  p("vent", "orange"),
]);
const FIN = changement("martinique", "jaune", "vert", [p("vent", "vert")]);

const message = (evenement: Evenement, langue: Langue = "fr") =>
  messageEmailAlerte(evenement, { base: BASE, langue, maintenant: MAINTENANT });

/** Texte lisible du HTML, sans l'aperçu masqué ni les styles. */
const lisible = (html: string) =>
  html
    .replace(/<style>[\s\S]*?<\/style>/, "")
    .replace(/<div class="apercu"[\s\S]*?<\/div>/, "")
    .replace(/<[^>]+>/g, " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replace(/\s+/g, " ");
const apercu = (html: string) => /<div class="apercu"[^>]*>([^<]*)<\/div>/.exec(html)?.[1];
const occurrences = (texte: string, motif: string) => texte.split(motif).length - 1;

describe("sujet : le fait principal", () => {
  it.each<[string, Evenement, string, string]>([
    ["vigilance orange", ORANGE, "Guadeloupe : vigilance orange, préparez-vous", "Guadeloupe: orange vigilance, get prepared"],
    [
      "vigilance rouge",
      changement("saint-martin", "orange", "rouge"),
      "Saint-Martin : vigilance rouge, protégez-vous",
      "Saint Martin: red vigilance, protect yourself",
    ],
    ["retour au vert", FIN, "Martinique : fin de la vigilance jaune", "Martinique: yellow vigilance ended"],
    [
      "avertissement du NHC",
      changement("porto-rico", "HWA", "HWR"),
      "Porto Rico : avertissement d'ouragan (Hurricane Warning), conditions attendues",
      "Puerto Rico: Hurricane Warning, conditions expected",
    ],
    [
      "veille du NHC",
      changement("haiti", "aucune", "TWA"),
      "Haïti : veille de tempête tropicale (Tropical Storm Watch), conditions possibles",
      "Haiti: Tropical Storm Watch, conditions possible",
    ],
    ["fin d'une veille", changement("cuba", "HWA", "aucune"), "Cuba : fin de la veille d'ouragan", "Cuba: Hurricane Watch ended"],
    ["fin d'un avertissement", changement("cuba", "TWR", "aucune"), "Cuba : fin de l'avertissement de tempête tropicale", "Cuba: Tropical Storm Warning ended"],
    [
      "entrée dans le rayon",
      RAYON,
      "Guadeloupe : ouragan de catégorie 3 Kyle à moins de 300 km",
      "Guadeloupe: Category 3 hurricane Kyle within 300 km",
    ],
  ])("%s", (_cas, evenement, fr, en) => {
    expect(message(evenement).sujet).toBe(fr);
    expect(message(evenement, "en").sujet).toBe(en);
  });
});

describe("aperçu, dans la liste des e-mails", () => {
  it("cite les phénomènes en cause et l'heure", () => {
    expect(apercu(message(ORANGE).html)).toBe(
      "Vent (orange), pluie et orages (jaune). Météo-France, 16 h 42, heure de la Guadeloupe.",
    );
    expect(apercu(message(ORANGE, "en").html)).toBe(
      "Wind (orange), rain and thunderstorms (yellow). Météo-France, 4:42 pm Guadeloupe time.",
    );
  });

  it("dit le retour au vert et l'heure", () => {
    expect(apercu(message(FIN).html)).toBe("Retour au vert. Météo-France, 16 h 42, heure de la Martinique.");
    expect(apercu(message(FIN, "en").html)).toBe("Back to green. Météo-France, 4:42 pm Martinique time.");
  });

  it("sans phénomène connu, garde la consigne et l'heure", () => {
    expect(apercu(message(changement("guadeloupe", "vert", "jaune")).html)).toBe(
      "Soyez attentifs. Météo-France, 16 h 42, heure de la Guadeloupe.",
    );
  });
});

describe("bandeau de niveau", () => {
  it.each<[Niveau, string, string]>([
    ["jaune", C["vig-jaune"], C["on-vig-clair"]],
    ["orange", C["vig-orange"], C["on-vig-clair"]],
    ["rouge", C["vig-rouge"], C["on-vig-fonce"]],
    ["violet", C["vig-violet"], C["on-vig-fonce"]],
    ["gris", C["vig-gris"], C["on-vig-fonce"]],
  ])("vigilance %s : fond et texte de DESIGN.md", (niveau, fond, encre) => {
    const { html } = message(changement("guadeloupe", "vert", niveau));
    expect(html).toMatch(new RegExp(`<td class="niv-${niveau}"[^>]*background-color:${fond};color:${encre};`));
  });

  it.each([
    ["HWR", C["nhc-hwr"], C["on-vig-fonce"]],
    ["TWR", C["nhc-twr"], C["on-vig-fonce"]],
    ["HWA", C["nhc-hwa"], C["on-vig-clair"]],
    ["TWA", C["nhc-twa"], C["on-vig-clair"]],
  ] as const)("alerte NHC %s : fond et texte de DESIGN.md", (code, fond, encre) => {
    const { html } = message(changement("haiti", "aucune", code));
    expect(html).toMatch(new RegExp(`<td class="niv-${code}"[^>]*background-color:${fond};color:${encre};`));
  });

  it("écrit l'île, la consigne en titre et le niveau en toutes lettres", () => {
    const { html } = message(ORANGE);
    expect(html).toMatch(/<h1[^>]*>Préparez-vous<\/h1>/);
    expect(lisible(html)).toContain("Guadeloupe Préparez-vous Vigilance orange ");
  });

  it("en anglais, garde les termes d'origine de Météo-France (US-10)", () => {
    expect(lisible(message(ORANGE, "en").html)).toContain("Guadeloupe Get prepared Orange vigilance (Vigilance orange, Préparez-vous) ");
  });

  it("au retour au vert, reprend le libellé de Météo-France sur la couleur de marque", () => {
    const { html } = message(FIN);
    expect(html).toMatch(new RegExp(`<td class="niv-vert"[^>]*background-color:${C.header};color:${C["header-text"]};`));
    expect(html).toMatch(/<h1[^>]*>Pas de vigilance particulière<\/h1>/);
    expect(lisible(html)).toContain("Vigilance verte");
  });
});

describe("corps", () => {
  it("texte brut complet d'une vigilance", () => {
    expect(message(ORANGE).texte).toBe(
      [
        "Guadeloupe : Préparez-vous",
        "Vigilance orange",
        "",
        "L'île était en vigilance jaune.",
        "",
        "Phénomènes en vigilance",
        "- Vent : orange",
        "- Pluie et orages : jaune",
        "",
        "Source : Météo-France, 16 h 42, heure de la Guadeloupe (https://meteofrance.gp/fr/vigilance/guadeloupe)",
        `Voir quoi faire : ${BASE}/fr/iles/guadeloupe/alerte`,
        "",
        "Siklon ne remplace pas les consignes officielles. Suivez les autorités locales.",
        `Gérer vos alertes : ${BASE}/fr/compte`,
      ].join("\n"),
    );
  });

  it("texte brut complet en anglais, au retour au vert", () => {
    expect(message(FIN, "en").texte).toBe(
      [
        "Martinique: No particular vigilance",
        "Green vigilance (Vigilance verte, Pas de vigilance particulière)",
        "",
        "The island was under yellow vigilance.",
        "",
        "Source: Météo-France, 4:42 pm Martinique time (https://meteofrance.mq/fr/vigilance)",
        `View Martinique: ${BASE}/en/iles/martinique`,
        "",
        "Siklon does not replace official instructions. Follow local authorities.",
        `Manage your alerts: ${BASE}/en/compte`,
      ].join("\n"),
    );
  });

  it("liste les phénomènes au moins jaunes, avec leur niveau en toutes lettres, dans l'ordre de l'US-30", () => {
    const texte = lisible(message(ORANGE).html);
    expect(texte).toContain("Vent Orange Pluie et orages Jaune");
    expect(texte).not.toContain("Vagues");
  });

  it("n'écrit le niveau précédent qu'une fois", () => {
    const { html, texte } = message(changement("guadeloupe", "jaune", "orange"));
    for (const contenu of [lisible(html), texte]) expect(occurrences(contenu.toLowerCase(), "vigilance jaune")).toBe(1);
  });

  it.each<[string, Evenement, string, string]>([
    ["alerte", ORANGE, "Voir quoi faire", "/fr/iles/guadeloupe/alerte"],
    ["retour au vert", FIN, "Voir la Martinique", "/fr/iles/martinique"],
    ["fin NHC", changement("haiti", "TWA", "aucune"), "Voir Haïti", "/fr/iles/haiti"],
    ["entrée dans le rayon", RAYON, "Voir la fiche de Kyle", "/fr/systemes/al052026"],
  ])("le bouton dit où il mène : %s", (_cas, evenement, libelle, chemin) => {
    const { html, texte } = message(evenement);
    expect(html).toMatch(new RegExp(`<a class="bouton" href="${BASE}${chemin}"[^>]*>${libelle}</a>`));
    expect(texte).toContain(`${libelle} : ${BASE}${chemin}`);
  });

  it("NHC : définition en titre, type avec son terme d'origine, précédent, source et heure", () => {
    const { html, texte } = message(changement("porto-rico", "HWA", "HWR"));
    expect(html).toMatch(/<h1[^>]*>Conditions attendues<\/h1>/);
    expect(texte).toContain("Avertissement d'ouragan (Hurricane Warning)\n\nL'île était sous veille d'ouragan.");
    expect(texte).toContain("Source : NHC, 16 h 42, heure de Porto Rico (https://www.nhc.noaa.gov/)");
  });

  it("fin des alertes NHC : dit que l'heure est celle de la lecture par Siklon", () => {
    const { html, texte } = message(changement("cuba", "TWR", "aucune"));
    expect(html).toMatch(/<h1[^>]*>Plus d'alerte en cours<\/h1>/);
    expect(texte).toContain("Ni veille ni avertissement du NHC");
    expect(texte).toContain("Source : NHC, lu par Siklon : 15 h 42, heure de Cuba");
  });

  it("entrée dans le rayon : une estimation Siklon, jamais un niveau officiel, chaque heure avec son fuseau", () => {
    const { html, texte } = message(RAYON);
    expect(html).toMatch(/<h1[^>]*>Kyle à moins de 300\u00a0km<\/h1>/);
    expect(texte).toBe(
      [
        "Guadeloupe : Kyle à moins de 300\u00a0km",
        "Estimation Siklon",
        "",
        "C'est le moment de se préparer : pour un cyclone de taille moyenne, cette alerte arrive avant les vents de tempête.",
        "Au plus près : 18 décembre vers 2 h, heure de la Guadeloupe, à environ 180 km.",
        "",
        "Source : NHC, avis n° 12, 11 h 00, heure de la Guadeloupe (https://www.nhc.noaa.gov/text/MIATCPAT1.shtml)",
        `Voir la fiche de Kyle : ${BASE}/fr/systemes/al052026`,
        "",
        "Siklon ne remplace pas les consignes officielles. Suivez les autorités locales.",
        `Gérer vos alertes : ${BASE}/fr/compte`,
      ].join("\n"),
    );
    expect(texte).not.toMatch(/vigilance/i);
  });

  it.each<[string, Evenement]>([
    ["vigilance", ORANGE],
    ["retour au vert", FIN],
    ["NHC", changement("porto-rico", "HWA", "HWR")],
    ["fin NHC", changement("cuba", "TWR", "aucune")],
    ["rayon", RAYON],
  ])("le HTML contient chaque information du texte brut : %s", (_cas, evenement) => {
    for (const langue of ["fr", "en"] as const) {
      const { html, texte } = message(evenement, langue);
      const lu = lisible(html).toLowerCase();
      const adresses = html.replaceAll("&amp;", "&");
      for (const url of texte.match(/https:\/\/[^\s)]+/g) ?? []) expect(adresses).toContain(`href="${url}"`);
      const mots = texte.replace(/https:\/\/[^\s)]+/g, "").toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
      for (const mot of mots) expect(lu).toContain(mot);
    }
  });

  it("aucune image, et la langue du compte est déclarée", () => {
    expect(message(ORANGE).html).not.toMatch(/<img|url\(/);
    expect(message(ORANGE, "en").html).toContain('<html lang="en">');
  });

  it("échappe un nom de système reçu du NHC", () => {
    const { html } = message({ ...RAYON, systeme: { ...RAYON.systeme, nom: "<b>K</b>" } });
    expect(html).not.toContain("<b>K</b>");
    expect(html).toContain("&lt;b&gt;K&lt;/b&gt;");
  });
});
