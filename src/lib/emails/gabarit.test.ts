// @vitest-environment node
import { describe, expect, it } from "vitest";
import { JETONS_CLAIR as C, JETONS_SOMBRE as S } from "../pwa/jetons";
import { type Couleur, bandeau, bouton, discret, lien, lignesNiveaux, pageEmail, paragraphe } from "./gabarit";

const BANDEAU = { surtitre: "Guadeloupe", titre: "Protégez-vous", detail: "Vigilance rouge", couleur: "rouge" } as const;

const PAGE = pageEmail("fr", [
  bandeau(BANDEAU),
  lignesNiveaux("Phénomènes en vigilance", [
    { nom: "Vent", niveau: "Rouge", couleur: "rouge" },
    { nom: "Pluie et orages", niveau: "Jaune", couleur: "jaune" },
  ]),
  paragraphe("Préparez-vous. a < b & c"),
  bouton("Voir la fiche", "https://siklon.example/fr/iles/guadeloupe?a=1&b=2"),
  discret(`Source : ${lien("NHC", "https://www.nhc.noaa.gov/")}`),
]);

/** Règles CSS du mode sombre, entre `@media (prefers-color-scheme: dark) {` et la fin du bloc <style>. */
const SOMBRE = PAGE.slice(PAGE.indexOf("@media (prefers-color-scheme: dark)"), PAGE.indexOf("</style>"));

describe("mise en page des e-mails (#207)", () => {
  it("annonce aux clients mail un affichage clair et sombre", () => {
    expect(PAGE).toMatch(/^<!doctype html>\n<html lang="fr">/);
    expect(PAGE).toContain('<meta name="color-scheme" content="light dark">');
    expect(PAGE).toContain('<meta name="supported-color-schemes" content="light dark">');
  });

  it("écrit en encre sur papier, avec les polices G et des repli système", () => {
    expect(PAGE).toContain(`background-color:${C.bg};color:${C.text};`);
    expect(PAGE).toContain("font-family:'Atkinson Hyperlegible Next',system-ui,-apple-system,'Segoe UI',sans-serif;");
    expect(PAGE).toMatch(/<h1 style="[^"]*font-family:'Bricolage Grotesque',system-ui/);
  });

  it("passe en Veilleuse quand le client mail est en mode sombre : noir pur, texte blanc cassé, turquoise", () => {
    expect(SOMBRE).toContain(`background-color:${S.bg} !important`);
    expect(SOMBRE).toContain(`color:${S.text} !important`);
    expect(SOMBRE).toMatch(new RegExp(`\\.bouton \\{[^}]*background-color:${S.accent} !important;[^}]*color:${S["on-accent"]} !important`));
    expect(SOMBRE).toContain(`a, .accent { color:${S.accent} !important; }`);
    expect(SOMBRE).toMatch(new RegExp(`\\.discret \\{[^}]*color:${S["text-2"]} !important`));
  });

  it("fait du lien principal un bouton Lagon de 44 px de haut au moins", () => {
    expect(PAGE).toContain(
      `<a class="bouton" href="https://siklon.example/fr/iles/guadeloupe?a=1&amp;b=2" style="display:inline-block;min-height:44px;line-height:44px;padding:0 22px;border-radius:22px;background-color:${C.accent};color:${C["on-accent"]};font-weight:700;text-decoration:none;">Voir la fiche</a>`,
    );
  });

  it("n'emploie que des couleurs des jetons de DESIGN.md", () => {
    const jetons = new Set<string>([...Object.values(C), ...Object.values(S)]);
    for (const couleur of PAGE.match(/#[0-9A-Fa-f]{6}/g) ?? []) expect(jetons).toContain(couleur);
  });

  it("échappe les textes", () => {
    expect(PAGE).toContain("Préparez-vous. a &lt; b &amp; c");
    expect(pageEmail("en", [bandeau({ ...BANDEAU, titre: "<b>x</b>" })])).toContain("&lt;b&gt;x&lt;/b&gt;");
  });

  it("place l'aperçu en tête du corps, masqué à l'ouverture, et seulement s'il existe (US-35)", () => {
    expect(pageEmail("fr", [paragraphe("Corps")], "Vent & pluie")).toMatch(
      /<body[^>]*>\n<div class="apercu" style="display:none;[^"]*">Vent &amp; pluie<\/div>/,
    );
    expect(PAGE).not.toContain('class="apercu"');
  });

  it("dessine le bandeau en tableau de présentation, lu par les clients mail anciens (US-35)", () => {
    expect(PAGE).toMatch(
      new RegExp(`<table role="presentation"[^>]*><tr><td class="niv-rouge" bgcolor="${C["vig-rouge"]}" style="[^"]*border-radius:20px;`),
    );
  });

  it("sépare les phénomènes par un filet, avec une pastille qui écrit le niveau (US-35)", () => {
    expect(PAGE).toContain("Phénomènes en vigilance");
    expect(PAGE.match(new RegExp(`<td class="filet"[^>]*border-top:1px solid ${C.soft};`, "g"))).toHaveLength(4);
    expect(PAGE).toMatch(new RegExp(`<span class="niv-jaune" style="[^"]*background-color:${C["vig-jaune"]};color:${C["on-vig-clair"]};[^"]*">Jaune</span>`));
    expect(SOMBRE).toContain(`.filet { border-color:${S.soft} !important; }`);
  });

  it.each<[Couleur, string, string]>([
    ["vert", S.header, S["header-text"]],
    ["rouge", S["vig-rouge"], C["on-vig-fonce"]],
    ["violet", S["vig-violet"], C["on-vig-fonce"]],
    ["gris", S["vig-gris"], C["on-vig-fonce"]],
    ["HWR", S["nhc-hwr"], C["on-vig-fonce"]],
    ["TWR", S["nhc-twr"], C["on-vig-fonce"]],
    ["jaune", C["vig-jaune"], C["on-vig-clair"]],
    ["orange", C["vig-orange"], C["on-vig-clair"]],
    ["HWA", C["nhc-hwa"], C["on-vig-clair"]],
    ["TWA", C["nhc-twa"], C["on-vig-clair"]],
  ])("en Veilleuse, le niveau %s prend les couleurs de DESIGN.md (US-35)", (couleur, fond, encre) => {
    expect(SOMBRE).toContain(`.niv-${couleur} { background-color:${fond} !important; color:${encre} !important; }`);
  });
});
