// Importe les mesures des stations antillaises pendant les cyclones (US-19) :
//   npm run import:mesures -- <dossier>
// Le dossier contient les fichiers horaires de Météo-France H_971_… et H_972_… (.csv.gz ou .csv), sans
// période manquante (data.gouv.fr, « Données climatologiques de base - horaires »). À relancer après
// chaque import HURDAT2 : les trajectoires de la base fixent les heures retenues.
// La connexion vient de DATABASE_URL, comme pour l'import HURDAT2. Tout ou rien, en une transaction.
import { createReadStream, readdirSync } from "node:fs";
import { join } from "node:path";
import { createGunzip } from "node:zlib";
import pg from "pg";
import { type ConfigurationConnexion, configurationConnexion } from "../src/lib/db/config";
import { lireDernierImport, lireSaison, type TempeteHistorique } from "../src/lib/db/historique";
import { remplacerMesures } from "../src/lib/db/mesures";
import { verifierFichiers } from "../src/lib/mesures/fichiers";
import { calculateurMesures } from "../src/lib/mesures/maxima";
import { lecteurHoraire } from "../src/lib/mesures/parseur";
import { STATIONS_MESURES } from "../src/lib/mesures/stations";

function arreter(message: string): never {
  console.error(message);
  process.exit(1);
}

const dossier = process.argv[2];
if (!dossier) arreter("Usage : npm run import:mesures -- <dossier des fichiers H_971_… et H_972_…>");

const fichiers = readdirSync(dossier)
  .filter((nom) => /\.csv(\.gz)?$/.test(nom))
  .sort();
const periode = verifierFichiers(fichiers);
if (!periode.ok) arreter(`${periode.erreurs.join("\n")}\nImport annulé, la base n'a pas été modifiée.`);

const postes = new Set(
  Object.values(STATIONS_MESURES)
    .flat()
    .map((s) => s.poste),
);

function ouvrir(chemin: string) {
  const brut = createReadStream(chemin);
  if (!chemin.endsWith(".gz")) return brut;
  const decompresse = createGunzip();
  // pipe() ne transmet pas les erreurs : sans cela, un fichier illisible bloquerait l'import.
  brut.on("error", (erreur) => decompresse.destroy(erreur));
  return brut.pipe(decompresse);
}

/** Donne chaque relevé des stations retenues, ligne par ligne : les fichiers sont trop gros pour la mémoire. */
async function* lireReleves(nom: string) {
  let lire: ReturnType<typeof lecteurHoraire> | null = null;
  let reste = "";
  let numero = 0;
  const traiter = (ligne: string) => {
    numero += 1;
    try {
      if (lire) return lire(ligne);
      lire = lecteurHoraire(ligne, postes);
      return null;
    } catch (erreur) {
      throw new Error(`${nom}, ligne ${numero} : ${erreur instanceof Error ? erreur.message : "illisible"}`);
    }
  };
  // Découpage à la main : readline n'attend pas les erreurs du flux (archive tronquée).
  for await (const bloc of ouvrir(join(dossier, nom)).setEncoding("utf8")) {
    const lignes = (reste + bloc).split("\n");
    reste = lignes.pop()!;
    for (const ligne of lignes) {
      const releve = traiter(ligne);
      if (releve) yield releve;
    }
  }
  const dernier = reste === "" ? null : traiter(reste);
  if (dernier) yield dernier;
  if (numero < 2) throw new Error(`${nom} : fichier vide`);
}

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
  const { premiereAnnee } = periode;
  const derniereAnnee = Math.min(periode.derniereAnnee, derniereSaison);

  const tempetes: TempeteHistorique[] = [];
  for (let annee = premiereAnnee; annee <= derniereAnnee; annee += 1) {
    tempetes.push(...(await lireSaison(client, annee)));
  }

  const calcul = calculateurMesures(tempetes);
  for (const fichier of fichiers) {
    let nb = 0;
    for await (const releve of lireReleves(fichier)) {
      calcul.ajouter(releve);
      nb += 1;
    }
    console.log(`${fichier} : ${nb} relevés des stations retenues`);
  }
  const mesures = calcul.resultat();
  await remplacerMesures(client, { fichiers, premiereAnnee, derniereAnnee, mesures });
  console.log(`Import terminé : ${mesures.length} mesures, saisons ${premiereAnnee} à ${derniereAnnee}.`);
} catch (erreur) {
  console.error(erreur instanceof Error ? erreur.message : "erreur inconnue");
  console.error("Import annulé, la base n'a pas été modifiée.");
  process.exitCode = 1;
} finally {
  await client.end();
}
