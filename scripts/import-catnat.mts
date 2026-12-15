// Importe les arrêtés de catastrophe naturelle des communes des Antilles françaises (US-20) :
//   npm run import:catnat -- <chemin>/catnat_gaspar_AAAA-MM-JJ.csv
// Le fichier vient de l'archive gaspar.zip de Géorisques (base GASPAR, Licence Ouverte 2.0), extraite avec unzip.
// La date du nom de fichier est citée comme millésime. À relancer à chaque nouvelle version de la base.
// La connexion vient de DATABASE_URL, comme pour l'import HURDAT2. Tout ou rien, en une transaction.
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import pg from "pg";
import { lireArretesCatnat, millesimeFichier } from "../src/lib/catnat/parseur";
import { type ConfigurationConnexion, configurationConnexion } from "../src/lib/db/config";
import { remplacerArretes } from "../src/lib/db/catnat";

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
  await remplacerArretes(client, { fichier, arretes });
  const parIle = new Map<string, number>();
  for (const { ileSlug } of arretes) parIle.set(ileSlug, (parIle.get(ileSlug) ?? 0) + 1);
  const detail = [...parIle].map(([ile, nb]) => `${ile} ${nb}`).join(", ");
  console.log(`Import terminé : ${arretes.length} lignes d'arrêtés (${detail}).`);
} catch (erreur) {
  console.error(erreur instanceof Error ? erreur.message : "erreur inconnue");
  console.error("Import annulé, la base n'a pas été modifiée.");
  process.exitCode = 1;
} finally {
  await client.end();
}
