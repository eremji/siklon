// Régénère src/app/favicon.ico à partir de src/app/icon.svg (#207) : chaque taille est rendue en PNG
// par le Chromium de Playwright, puis rangée dans un fichier ICO (format à entrées PNG, lu par tous
// les navigateurs actuels). À relancer si l'icône change : node scripts/favicon.mts
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const TAILLES = [16, 32, 48];
const APP = join(import.meta.dirname, "../src/app");
const svg = readFileSync(join(APP, "icon.svg")).toString("base64");

const navigateur = await chromium.launch();
const images: Buffer[] = [];
for (const taille of TAILLES) {
  const page = await navigateur.newPage({ viewport: { width: taille, height: taille }, deviceScaleFactor: 1 });
  await page.setContent(
    `<body style="margin:0"><img src="data:image/svg+xml;base64,${svg}" width="${taille}" height="${taille}" style="display:block"></body>`,
  );
  await page.locator("img").evaluate((img: HTMLImageElement) => img.decode());
  images.push(await page.screenshot({ omitBackground: true }));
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
