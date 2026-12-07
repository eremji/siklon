// Lecture des b-decks provisoires d'une saison sur le serveur du NHC (US-18, décision du 2026-12-07).
// Pendant l'année, les fichiers sont dans `atcf/btk/` ; ensuite, compressés dans `atcf/archive/<année>/`.
// Seuls ces deux répertoires de ftp.nhc.noaa.gov sont lus (liste blanche), et seuls les noms de
// fichiers qui suivent le motif attendu sont demandés : aucune URL n'est reprise telle quelle d'une réponse.
import { gunzipSync } from "node:zlib";
import type { TempeteHurdat2 } from "../hurdat2/parseur";
import { DELAI_MAX_MS } from "../nhc/client";
import { parserBdeck } from "./bdeck";

export const URL_BTK = "https://ftp.nhc.noaa.gov/atcf/btk/";
export const URL_ARCHIVE_ATCF = "https://ftp.nhc.noaa.gov/atcf/archive/";

/** Numéros des systèmes de l'Atlantique ; au-delà viennent les essais (80 à 89) et les « invests » (90 à 99). */
const NUMERO_MAX = 49;

export interface SaisonProvisoire {
  annee: number;
  tempetes: TempeteHurdat2[];
  /** Fichiers écartés parce qu'invalides. */
  rejetes: number;
  /** Dernière modification d'un fichier par le NHC (ISO), ou null si le serveur ne la donne pas. */
  misAJourLe: string | null;
  /** Heure de lecture (ISO). */
  luLe: string;
}

interface Options {
  lire?: (url: string, init?: RequestInit) => Promise<Response>;
  maintenant?: () => Date;
}

const INIT: RequestInit = { redirect: "error", cache: "no-store" };

/** Noms des b-decks de l'Atlantique de la saison cités par une page de répertoire. */
function fichiersCites(page: string, annee: number, compresses: boolean): string[] {
  const motif = new RegExp(`href="(bal(\\d{2})${annee}\\.dat${compresses ? "\\.gz" : ""})"`, "g");
  const noms = [...page.matchAll(motif)].filter((m) => Number(m[2]) >= 1 && Number(m[2]) <= NUMERO_MAX).map((m) => m[1]);
  return [...new Set(noms)];
}

/** Saison lue sur le serveur du NHC ; rejette si le serveur répond en erreur, pour qu'une saison incomplète ne soit pas mise en cache. */
export async function lireSaisonProvisoire(
  annee: number,
  { lire = fetch, maintenant = () => new Date() }: Options = {},
): Promise<SaisonProvisoire> {
  const demander = async (url: string) => {
    const reponse = await lire(url, { ...INIT, signal: AbortSignal.timeout(DELAI_MAX_MS) });
    if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
    return reponse;
  };

  let base = URL_BTK;
  let compresses = false;
  let noms = fichiersCites(await (await demander(URL_BTK)).text(), annee, false);
  if (noms.length === 0) {
    base = `${URL_ARCHIVE_ATCF}${annee}/`;
    compresses = true;
    const archive = await lire(base, { ...INIT, signal: AbortSignal.timeout(DELAI_MAX_MS) });
    if (archive.status === 404) noms = [];
    else if (!archive.ok) throw new Error(`HTTP ${archive.status}`);
    else noms = fichiersCites(await archive.text(), annee, true);
  }

  const lus = await Promise.all(
    noms.map(async (nom) => {
      const reponse = await demander(`${base}${nom}`);
      const octets = Buffer.from(await reponse.arrayBuffer());
      let texte: string | null;
      try {
        texte = (compresses ? gunzipSync(octets) : octets).toString("utf8");
      } catch {
        texte = null;
      }
      const modifie = Date.parse(reponse.headers.get("last-modified") ?? "");
      return { tempete: texte === null ? null : parserBdeck(texte), modifie: Number.isNaN(modifie) ? null : modifie };
    }),
  );

  const tempetes = lus.flatMap((l) => (l.tempete && l.tempete.annee === annee ? [l.tempete] : []));
  const rejetes = lus.length - tempetes.length;
  if (rejetes > 0) console.warn(`b-decks ${annee} : ${rejetes} fichier(s) écarté(s) car invalides`);
  const dates = lus.flatMap((l) => (l.modifie === null ? [] : [l.modifie]));
  return {
    annee,
    tempetes,
    rejetes,
    misAJourLe: dates.length > 0 ? new Date(Math.max(...dates)).toISOString() : null,
    luLe: maintenant().toISOString(),
  };
}
