// Mise en page des e-mails de Siklon (#207, refonte G) : connexion (US-05) et alertes (US-07).
// Jetons de DESIGN.md en styles en ligne (thème clair), et le thème Veilleuse dans une règle
// `prefers-color-scheme: dark` pour les clients mail qui la lisent (Apple Mail, iOS…). Les autres
// inversent eux-mêmes les couleurs : encre sur papier et Lagon y restent lisibles. Polices G citées
// avec des polices système en repli, sans police téléchargée ni image : rien ne dépend d'un blocage.
import type { Langue } from "../langues";
import { JETONS_CLAIR as C, JETONS_SOMBRE as S } from "../pwa/jetons";

export const echapper = (texte: string) =>
  texte.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const TEXTE = "font-family:'Atkinson Hyperlegible Next',system-ui,-apple-system,'Segoe UI',sans-serif;";
const TITRE = "font-family:'Bricolage Grotesque',system-ui,-apple-system,'Segoe UI',sans-serif;";

const VEILLEUSE = `@media (prefers-color-scheme: dark) {
  body, .fond { background-color:${S.bg} !important; color:${S.text} !important; }
  a, .accent { color:${S.accent} !important; }
  .bouton { background-color:${S.accent} !important; color:${S["on-accent"]} !important; }
  .discret { color:${S["text-2"]} !important; }
}`;

export const titre = (texte: string) =>
  `<h1 class="titre" style="${TITRE}font-size:24px;line-height:1.2;font-weight:800;letter-spacing:-0.01em;margin:0 0 12px;">${echapper(texte)}</h1>`;

export const paragraphe = (texte: string) => `<p style="margin:0 0 16px;">${echapper(texte)}</p>`;

/** Lien en ligne : HTML à placer dans `discret` ou `paragrapheHtml`. */
export const lien = (libelle: string, url: string) =>
  `<a href="${echapper(url)}" style="color:${C.accent};">${echapper(libelle)}</a>`;

/** Paragraphe dont le HTML est déjà échappé (texte passé par `echapper`, liens par `lien`). */
export const paragrapheHtml = (html: string) => `<p style="margin:0 0 16px;">${html}</p>`;

/** Petit texte secondaire (source, mention, réglages) ; HTML déjà échappé. */
export const discret = (html: string) =>
  `<p class="discret" style="margin:0 0 12px;font-size:14px;color:${C["text-2"]};">${html}</p>`;

/** Lien principal du message, en bouton Lagon (cible de 44 px, DESIGN.md). */
export const bouton = (libelle: string, url: string) =>
  `<p style="margin:0 0 20px;"><a class="bouton" href="${echapper(url)}" style="display:inline-block;min-height:44px;line-height:44px;padding:0 22px;border-radius:22px;background-color:${C.accent};color:${C["on-accent"]};font-weight:700;text-decoration:none;">${echapper(libelle)}</a></p>`;

export function pageEmail(langue: Langue, blocs: string[]): string {
  return `<!doctype html>
<html lang="${langue}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<style>
:root { color-scheme: light dark; }
${VEILLEUSE}
</style>
</head>
<body class="fond" style="margin:0;padding:0;background-color:${C.bg};color:${C.text};${TEXTE}font-size:16px;line-height:1.5;">
<div class="fond" style="max-width:560px;margin:0 auto;padding:24px 20px;background-color:${C.bg};color:${C.text};">
<p style="${TITRE}font-size:18px;font-weight:800;letter-spacing:-0.02em;margin:0 0 20px;">Sikl<span class="accent" style="color:${C.accent};">o</span>n</p>
${blocs.join("\n")}
</div>
</body>
</html>`;
}
