// Importe les arrêtés de catastrophe naturelle des communes des Antilles françaises (US-20) :
//   npm run import:catnat -- <chemin>/catnat_gaspar_AAAA-MM-JJ.csv
// Le fichier vient de l'archive gaspar.zip de Géorisques (base GASPAR, Licence Ouverte 2.0), extraite avec unzip.
// La date du nom de fichier est citée comme millésime. À relancer à chaque nouvelle version de la base : les arrêtés
// sont rapprochés des trajectoires en base (table catnat_cyclones). L'import HURDAT2 refait ce rapprochement avec
// les arrêtés déjà en base (US-34) : inutile de relancer celui-ci après lui.
// La connexion vient de DATABASE_URL, comme pour l'import HURDAT2. Tout ou rien, en une transaction.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import pg from "pg";
import { lireArretesCatnat, millesimeFichier } from "../src/lib/catnat/parseur";
import { liensCyclones } from "../src/lib/catnat/rapprochement";
import { type ConfigurationConnexion, configurationConnexion } from "../src/lib/db/config";
import { remplacerArretes } from "../src/lib/db/catnat";
import { lireDernierImport, lireSaison, type TempeteHistorique } from "../src/lib/db/historique";

function arreter(message: string): never {
  console.error(message);
  process.exit(1);
}

const chemin = process.argv[2];
if (!chemin) arreter("Usage : npm run import:catnat -- <chemin>/catnat_gaspar_AAAA-MM-JJ.csv");
const fichier = basename(chemin);
if (millesimeFichier(fichier) === null) arreter(`Nom inattendu : ${fichier} (attendu catnat_gaspar_AAAA-MM-JJ.csv).`);

let arretes: ReturnType<typeof lireArretesCatnat>;
try {
  // 40 Mo : lu en une fois, sans risque pour la mémoire.
  arretes = lireArretesCatnat(readFileSync(chemin, "utf8"));
} catch (erreur) {
  arreter(`${fichier} : ${erreur instanceof Error ? erreur.message : "illisible"}\nImport annulé, la base n'a pas été modifiée.`);
}
if (arretes.length === 0) arreter(`${fichier} : aucun arrêté aux Antilles, import annulé.`);

let configuration: ConfigurationConnexion;
try {
  configuration = configurationConnexion(process.env);
} catch (erreur) {
  arreter(erreur instanceof Error ? erreur.message : "configuration invalide");
}

const client = new pg.Client(configuration);
await client.connect();
try {
  const derniereSaison = (await lireDernierImport(client))?.derniereAnnee;
  if (!derniereSaison) throw new Error("aucune trajectoire en base : lancer d'abord npm run import:hurdat2");
  // Un événement de début janvier peut suivre un cyclone de la saison précédente.
  const premiereSaison = Math.min(...arretes.map((a) => Number(a.dateDebut.slice(0, 4)))) - 1;
  const tempetes: TempeteHistorique[] = [];
  for (let annee = premiereSaison; annee <= derniereSaison; annee += 1) tempetes.push(...(await lireSaison(client, annee)));
  const liens = liensCyclones(tempetes, arretes);
  await remplacerArretes(client, { fichier, arretes, liens });
  const parIle = new Map<string, number>();
  for (const { ileSlug } of arretes) parIle.set(ileSlug, (parIle.get(ileSlug) ?? 0) + 1);
  const detail = [...parIle].map(([ile, nb]) => `${ile} ${nb}`).join(", ");
  console.log(`Import terminé : ${arretes.length} lignes d'arrêtés (${detail}).`);
  const lies = new Set(liens.map((l) => l.idGaspar)).size;
  console.log(`${lies} arrêtés rapprochés d'un cyclone (${tempetes.length} cyclones HURDAT2 lus, saisons ${premiereSaison} à ${derniereSaison}).`);
} catch (erreur) {
  console.error(erreur instanceof Error ? erreur.message : "erreur inconnue");
  console.error("Import annulé, la base n'a pas été modifiée.");
  process.exitCode = 1;
} finally {
  await client.end();
}
