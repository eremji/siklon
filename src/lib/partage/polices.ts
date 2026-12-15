// Polices de l'image d'aperçu (US-21, polices G de #207) : Bricolage Grotesque 800 pour le titre,
// Atkinson Hyperlegible Next 400 et 700 pour le reste, en WOFF (next/og ne lit pas le woff2 de
// next/font). Lues une fois, au chargement du module, comme le recommande la doc de next/og ;
// fichiers et licence dans assets/polices.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { POLICE_TEXTE, POLICE_TITRE } from "./DessinApercu";

export { POLICE_TEXTE, POLICE_TITRE };

async function lire(fichier: string): Promise<ArrayBuffer> {
  const octets = await readFile(join(process.cwd(), "assets/polices", fichier));
  return octets.buffer.slice(octets.byteOffset, octets.byteOffset + octets.byteLength) as ArrayBuffer;
}

const [titre, texte, texteGras] = await Promise.all([
  lire("BricolageGrotesque-800.woff"),
  lire("AtkinsonHyperlegibleNext-400.woff"),
  lire("AtkinsonHyperlegibleNext-700.woff"),
]);

export const POLICES_APERCU = [
  { name: POLICE_TITRE, data: titre, weight: 800 as const, style: "normal" as const },
  { name: POLICE_TEXTE, data: texte, weight: 400 as const, style: "normal" as const },
  { name: POLICE_TEXTE, data: texteGras, weight: 700 as const, style: "normal" as const },
];
