// @vitest-environment node
// Favicon de Siklon (#207) : /favicon.ico, que les navigateurs et les robots demandent d'eux-mêmes.
// C'est l'icône SVG (icon.svg) rendue en PNG à 16, 32 et 48 px, régénérée par scripts/favicon.mts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { JETONS_CLAIR } from "@/lib/pwa/jetons";

const ICO = readFileSync(join(import.meta.dirname, "favicon.ico"));
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

interface Entree {
  taille: number;
  image: Buffer;
}

function entrees(ico: Buffer): Entree[] {
  const nombre = ico.readUInt16LE(4);
  return Array.from({ length: nombre }, (_, i) => {
    const e = 6 + i * 16;
    const taille = ico[e] || 256;
    const longueur = ico.readUInt32LE(e + 8);
    const debut = ico.readUInt32LE(e + 12);
    return { taille, image: ico.subarray(debut, debut + longueur) };
  });
}

/** Premier pixel d'un PNG 8 bits RGBA, en #RRGGBB : sur la première ligne, aucun filtre ne le modifie. */
function premierPixel(png: Buffer): string {
  const morceaux: Buffer[] = [];
  let i = 8;
  let type = 0;
  while (i < png.length) {
    const longueur = png.readUInt32BE(i);
    const nom = png.toString("ascii", i + 4, i + 8);
    const donnees = png.subarray(i + 8, i + 8 + longueur);
    if (nom === "IHDR") type = donnees[9];
    if (nom === "IDAT") morceaux.push(donnees);
    i += 12 + longueur;
  }
  // Next.js refuse au build un ICO dont un PNG n'est pas en RGBA (type de couleur 6).
  expect(type).toBe(6);
  const brut = inflateSync(Buffer.concat(morceaux));
  return `#${[brut[1], brut[2], brut[3]].map((o) => o.toString(16).padStart(2, "0").toUpperCase()).join("")}`;
}

describe("favicon.ico", () => {
  it("est un fichier ICO avec les tailles 16, 32 et 48 px, chacune en PNG", () => {
    expect(ICO.readUInt16LE(0)).toBe(0);
    expect(ICO.readUInt16LE(2)).toBe(1);
    const liste = entrees(ICO);
    expect(liste.map((e) => e.taille)).toEqual([16, 32, 48]);
    for (const { taille, image } of liste) {
      expect(image.subarray(0, 8)).toEqual(PNG);
      expect(image.readUInt32BE(16)).toBe(taille);
      expect(image.readUInt32BE(20)).toBe(taille);
    }
  });

  it("dessine l'icône de Siklon : fond Lagon jusque dans les coins", () => {
    for (const { image } of entrees(ICO)) expect(premierPixel(image)).toBe(JETONS_CLAIR.header);
  });
});
