// @vitest-environment node
import { describe, expect, it } from "vitest";
import { JETONS_CLAIR as C, JETONS_SOMBRE as S } from "../pwa/jetons";
import { bouton, discret, lien, pageEmail, paragraphe, titre } from "./gabarit";

const PAGE = pageEmail("fr", [
  titre("Guadeloupe : vigilance orange"),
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
    expect(PAGE).toMatch(/<h1 class="titre" style="[^"]*font-family:'Bricolage Grotesque',system-ui/);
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
    expect(pageEmail("en", [titre("<b>x</b>")])).toContain("&lt;b&gt;x&lt;/b&gt;");
  });
});
