// Régénère src/app/favicon.ico à partir de src/app/icon.svg (#207) : chaque taille est dessinée dans
// un canvas par le Chromium de Playwright, encodée en PNG RGBA (Next.js refuse au build un autre
// format), puis rangée dans un fichier ICO à entrées PNG. À relancer si l'icône change :
// node scripts/favicon.mts
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { crc32, deflateSync } from "node:zlib";
import { chromium } from "@playwright/test";

function bloc(nom: string, donnees: Buffer): Buffer {
  const longueur = Buffer.alloc(4);
  longueur.writeUInt32BE(donnees.length);
  const corps = Buffer.concat([Buffer.from(nom, "ascii"), donnees]);
  const controle = Buffer.alloc(4);
  controle.writeUInt32BE(crc32(corps));
  return Buffer.concat([longueur, corps, controle]);
}

/** PNG 8 bits RGBA, sans filtre : chaque ligne commence par l'octet 0. */
function png(taille: number, rgba: number[]): Buffer {
  const entete = Buffer.alloc(13);
  entete.writeUInt32BE(taille, 0);
  entete.writeUInt32BE(taille, 4);
  entete[8] = 8;
  entete[9] = 6;
  const lignes = Buffer.alloc(taille * (taille * 4 + 1));
  for (let y = 0; y < taille; y++) {
    Buffer.from(rgba.slice(y * taille * 4, (y + 1) * taille * 4)).copy(lignes, y * (taille * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloc("IHDR", entete),
    bloc("IDAT", deflateSync(lignes)),
    bloc("IEND", Buffer.alloc(0)),
  ]);
}

const TAILLES = [16, 32, 48];
const APP = join(import.meta.dirname, "../src/app");
const svg = readFileSync(join(APP, "icon.svg")).toString("base64");

const navigateur = await chromium.launch();
const images: Buffer[] = [];
for (const taille of TAILLES) {
  const page = await navigateur.newPage();
  const rgba = await page.evaluate(
    async ({ source, cote }) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = cote;
      const contexte = canvas.getContext("2d")!;
      contexte.drawImage(image, 0, 0, cote, cote);
      return [...contexte.getImageData(0, 0, cote, cote).data];
    },
    { source: `data:image/svg+xml;base64,${svg}`, cote: taille },
  );
  images.push(png(taille, rgba));
  await page.close();
}
await navigateur.close();

// En-tête ICO (6 octets), une entrée de 16 octets par image, puis les PNG à la suite.
const entete = Buffer.alloc(6);
entete.writeUInt16LE(1, 2);
entete.writeUInt16LE(images.length, 4);
let position = 6 + 16 * images.length;
const entrees = images.map((png, i) => {
  const e = Buffer.alloc(16);
  e[0] = TAILLES[i];
  e[1] = TAILLES[i];
  e.writeUInt16LE(1, 4);
  e.writeUInt16LE(32, 6);
  e.writeUInt32LE(png.length, 8);
  e.writeUInt32LE(position, 12);
  position += png.length;
  return e;
});
writeFileSync(join(APP, "favicon.ico"), Buffer.concat([entete, ...entrees, ...images]));
console.log(`favicon.ico : ${TAILLES.join(", ")} px, ${position} octets`);
