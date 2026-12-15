// @vitest-environment node
import { describe, expect, it } from "vitest";
import { POLICE_TEXTE, POLICE_TITRE, POLICES_APERCU } from "./polices";

// next/og refuse un dessin de plus de 500 Ko, polices comprises.
const LIMITE_NEXT_OG = 500 * 1024;
// Signature d'un fichier WOFF (« wOFF ») : next/og lit le TTF, l'OTF et le WOFF, pas le woff2.
const WOFF = 0x774f4646;

describe("polices de l'image d'aperçu (#207, polices G)", () => {
  it("fournit Bricolage Grotesque 800 pour le titre et Atkinson Hyperlegible Next 400 et 700 pour le texte", () => {
    expect(POLICE_TITRE).toBe("Bricolage Grotesque");
    expect(POLICE_TEXTE).toBe("Atkinson Hyperlegible Next");
    expect(POLICES_APERCU.map(({ name, weight, style }) => ({ name, weight, style }))).toEqual([
      { name: "Bricolage Grotesque", weight: 800, style: "normal" },
      { name: "Atkinson Hyperlegible Next", weight: 400, style: "normal" },
      { name: "Atkinson Hyperlegible Next", weight: 700, style: "normal" },
    ]);
  });

  it("lit des fichiers WOFF, sous la limite de taille de next/og", () => {
    for (const { data } of POLICES_APERCU) expect(new DataView(data).getUint32(0)).toBe(WOFF);
    expect(POLICES_APERCU.reduce((total, { data }) => total + data.byteLength, 0)).toBeLessThan(LIMITE_NEXT_OG);
  });
});
