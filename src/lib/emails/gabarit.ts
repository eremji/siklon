// Mise en page des e-mails de Siklon (#207, refonte G) : connexion (US-05) et alertes (US-07).
// Jetons de DESIGN.md en styles en ligne (thème clair), et le thème Veilleuse dans une règle
// `prefers-color-scheme: dark` pour les clients mail qui la lisent (Apple Mail, iOS…). Les autres
// inversent eux-mêmes les couleurs : encre sur papier et Lagon y restent lisibles. Polices G citées
// avec des polices système en repli, sans police téléchargée ni image : rien ne dépend d'un blocage.
import type { Langue } from "../langues";
import type { CodeAlerte } from "../nhc/watches";
import { JETONS_CLAIR as C, JETONS_SOMBRE as S } from "../pwa/jetons";
import type { Niveau } from "../vigilance/niveaux";

export const echapper = (texte: string) =>
  texte.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const TEXTE = "font-family:'Atkinson Hyperlegible Next',system-ui,-apple-system,'Segoe UI',sans-serif;";
const TITRE = "font-family:'Bricolage Grotesque',system-ui,-apple-system,'Segoe UI',sans-serif;";

/** Couleur d'un bandeau ou d'une pastille (US-35) ; « vert » est aussi la couleur de marque, sans alerte. */
export type Couleur = Niveau | CodeAlerte;

/** Fond et texte de chaque niveau (DESIGN.md, « Couleurs de vigilance » et « watches/warnings »). */
const COULEURS: Record<Couleur, { fond: string; encre: string; sombre?: { fond: string; encre: string } }> = {
  vert: { fond: C.header, encre: C["header-text"], sombre: { fond: S.header, encre: S["header-text"] } },
  jaune: { fond: C["vig-jaune"], encre: C["on-vig-clair"] },
  orange: { fond: C["vig-orange"], encre: C["on-vig-clair"] },
  rouge: { fond: C["vig-rouge"], encre: C["on-vig-fonce"], sombre: { fond: S["vig-rouge"], encre: C["on-vig-fonce"] } },
  violet: { fond: C["vig-violet"], encre: C["on-vig-fonce"], sombre: { fond: S["vig-violet"], encre: C["on-vig-fonce"] } },
  gris: { fond: C["vig-gris"], encre: C["on-vig-fonce"], sombre: { fond: S["vig-gris"], encre: C["on-vig-fonce"] } },
  HWR: { fond: C["nhc-hwr"], encre: C["on-vig-fonce"], sombre: { fond: S["nhc-hwr"], encre: C["on-vig-fonce"] } },
  TWR: { fond: C["nhc-twr"], encre: C["on-vig-fonce"], sombre: { fond: S["nhc-twr"], encre: C["on-vig-fonce"] } },
  HWA: { fond: C["nhc-hwa"], encre: C["on-vig-clair"] },
  TWA: { fond: C["nhc-twa"], encre: C["on-vig-clair"] },
};

const NIVEAUX_VEILLEUSE = Object.entries(COULEURS)
  .map(([couleur, { fond, encre, sombre = { fond, encre } }]) =>
    `  .niv-${couleur} { background-color:${sombre.fond} !important; color:${sombre.encre} !important; }`,
  )
  .join("\n");

const VEILLEUSE = `@media (prefers-color-scheme: dark) {
  body, .fond { background-color:${S.bg} !important; color:${S.text} !important; }
  a, .accent { color:${S.accent} !important; }
  .bouton { background-color:${S.accent} !important; color:${S["on-accent"]} !important; }
  .discret { color:${S["text-2"]} !important; }
  .filet { border-color:${S.soft} !important; }
${NIVEAUX_VEILLEUSE}
}`;

const encreSur = (couleur: Couleur) => `background-color:${COULEURS[couleur].fond};color:${COULEURS[couleur].encre};`;

// Tableaux de présentation : Outlook ignore les marges intérieures et les fonds des autres blocs.
const TABLEAU = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;border-collapse:separate;">`;

/** Bandeau de niveau (US-35) : l'île, la consigne en grand, le niveau en toutes lettres. */
export const bandeau = ({ surtitre, titre, detail, couleur }: { surtitre: string; titre: string; detail: string; couleur: Couleur }) =>
  `${TABLEAU}<tr><td class="niv-${couleur}" bgcolor="${COULEURS[couleur].fond}" style="padding:20px;border-radius:20px;${encreSur(couleur)}">
<p style="margin:0 0 4px;font-weight:700;">${echapper(surtitre)}</p>
<h1 style="${TITRE}font-size:30px;line-height:1.15;font-weight:800;letter-spacing:-0.01em;margin:0 0 8px;color:inherit;">${echapper(titre)}</h1>
<p style="margin:0;">${echapper(detail)}</p>
</td></tr></table>`;

/** Lignes séparées par un filet, chacune avec une pastille qui écrit son niveau (US-35). */
export const lignesNiveaux = (titre: string, lignes: { nom: string; niveau: string; couleur: Couleur }[]) => {
  const cellule = `class="filet" style="padding:10px 0;border-top:1px solid ${C.soft};`;
  const rangs = lignes.map(
    ({ nom, niveau, couleur }) =>
      `<tr><td ${cellule}font-weight:700;">${echapper(nom)}</td><td ${cellule}" align="right"><span class="niv-${couleur}" style="display:inline-block;padding:4px 12px;border-radius:14px;font-size:14px;font-weight:700;${encreSur(couleur)}">${echapper(niveau)}</span></td></tr>`,
  );
  return `<h2 style="font-size:16px;line-height:1.5;font-weight:700;margin:0 0 8px;">${echapper(titre)}</h2>
${TABLEAU}${rangs.join("\n")}</table>`;
};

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

/** Texte montré après le sujet dans la liste des e-mails, masqué une fois l'e-mail ouvert (US-35). */
const enApercu = (texte: string) =>
  `<div class="apercu" style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${echapper(texte)}</div>\n`;

export function pageEmail(langue: Langue, blocs: string[], apercu = ""): string {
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
${apercu && enApercu(apercu)}<div class="fond" style="max-width:560px;margin:0 auto;padding:24px 20px;background-color:${C.bg};color:${C.text};">
<p style="${TITRE}font-size:18px;font-weight:800;letter-spacing:-0.02em;margin:0 0 20px;">Sikl<span class="accent" style="color:${C.accent};">o</span>n</p>
${blocs.join("\n")}
</div>
</body>
</html>`;
}
