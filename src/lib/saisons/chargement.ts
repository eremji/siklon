import "server-only";
// Sources des bilans de saison (US-18), dans le cache partagé entre instances (« use cache: remote ») :
// HURDAT2 change une fois par an (cache d'une journée), les b-decks à chaque nouvel avis du NHC
// (cache d'une heure : le NHC n'est lu qu'une fois par heure, quel que soit le nombre de visites).
// En mode fixture (tests e2e), les b-decks viennent de fichiers locaux et la page se place au jour
// de leur lecture, pour que ses bilans ne dépendent ni du réseau ni de la date.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cacheLife, cacheTag } from "next/cache";
import { lireSaison } from "../db/historique";
import { connexion } from "../db/pool";
import { chargerDernierImport } from "../historique/chargement";
import { issue, valeurOuRejet } from "../issue";
import { DUREE_CACHE_NHC } from "../nhc/cache";
import type { NomFixture } from "../nhc/source";
import { parserBdeck } from "./bdeck";
import { lireSaisonProvisoire, type SaisonProvisoire } from "./bdecks";
import { type BilanAffiche, bilansDesSaisons } from "./bilans";

/** Jour de lecture des b-decks de la fixture (voir __fixtures__/README.md). */
export const DATE_FIXTURE_SAISONS = new Date("2026-12-07T15:00:00Z");
const FICHIERS_FIXTURE = ["bal042026.dat", "bal092026.dat", "bal102026.dat"];

export async function chargerSaisonHurdat2(annee: number) {
  "use cache: remote";
  cacheLife("days");
  cacheTag("historique");
  return lireSaison(connexion(), annee);
}

async function issueSaisonProvisoire(annee: number) {
  "use cache: remote";
  const lue = await issue(() => lireSaisonProvisoire(annee));
  // Un échec n'est gardé qu'une minute : la saison revient dès que le NHC répond.
  if (lue.ok) cacheLife("hours");
  else cacheLife(DUREE_CACHE_NHC);
  return lue;
}

export async function chargerSaisonProvisoire(annee: number, fixture: NomFixture | null): Promise<SaisonProvisoire> {
  if (fixture) return saisonFixture(annee);
  return valeurOuRejet(await issueSaisonProvisoire(annee));
}

function saisonFixture(annee: number): SaisonProvisoire {
  if (annee !== DATE_FIXTURE_SAISONS.getUTCFullYear()) {
    return { annee, tempetes: [], rejetes: 0, misAJourLe: null, luLe: DATE_FIXTURE_SAISONS.toISOString() };
  }
  const dossier = join(process.cwd(), "src/lib/saisons/__fixtures__");
  const tempetes = FICHIERS_FIXTURE.flatMap((f) => parserBdeck(readFileSync(join(dossier, f), "utf8")) ?? []);
  return { annee, tempetes, rejetes: 0, misAJourLe: "2026-10-22T20:36:57.000Z", luLe: DATE_FIXTURE_SAISONS.toISOString() };
}

export interface BilansDeLaPage {
  bilans: BilanAffiche[];
  /** Version du fichier HURDAT2 importé (AAAA-MM-JJ), ou null si l'import est inconnu. */
  versionHurdat2: string | null;
}

export async function chargerBilans(fixture: NomFixture | null, maintenant = new Date()): Promise<BilansDeLaPage> {
  const dernierImport = await chargerDernierImport().catch((erreur: unknown) => {
    console.error("Import HURDAT2 inconnu :", erreur instanceof Error ? erreur.message : "erreur inconnue");
    return null;
  });
  const bilans = await bilansDesSaisons(fixture ? DATE_FIXTURE_SAISONS : maintenant, {
    derniereAnneeHurdat2: dernierImport?.derniereAnnee ?? null,
    lireHurdat2: chargerSaisonHurdat2,
    lireProvisoire: (annee) => chargerSaisonProvisoire(annee, fixture),
  });
  return { bilans, versionHurdat2: dernierImport?.versionNhc ?? null };
}
