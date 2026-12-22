// Vérification planifiée des alertes (US-07) : lit les sources, détecte les événements de chaque île
// (entrée d'un système dans le rayon, changement de niveau d'alerte) et prévient ceux qui la suivent.
// Appelée chaque minute (route /api/alertes/verifier) ; mémorise aussi le flux NHC, les niveaux de
// vigilance, les alertes NHC et les positions prévues lus en direct (US-11), et garde chaque changement
// d'alerte dans l'historique (US-09) et chaque événement des systèmes pour le fil (US-29).
// Deux vérifications simultanées ne préviennent qu'une fois : le niveau est enregistré par
// compare-and-set, chaque envoi réservé par canal.
import { INTERVALLE_MAX_LECTURE_NHC_MIN } from "../constantes";
import { enregistrerLecture, lireDerniereLecture, type SourceLue } from "../db/dernieresLectures";
import { ajouterEvenements, lireDerniersEvenements } from "../db/evenementsSystemes";
import type { Executeur } from "../db/historique";
import { changerNiveauVigilance, synchroniserAlertesNhc } from "../db/historiqueAlertes";
import { destinataires, enregistrerNiveau, lireNiveauxIles } from "../db/notifications";
import { evenementsAEcrire } from "../fil/evenementsSystemes";
import { type Emprise, type FichierVigilance, ILES, type Ile } from "../iles";
import type { Langue } from "../langues";
import type { EtatAlertesNhc } from "../nhc/alertes";
import type { EtatFlux } from "../nhc/client";
import { type Menace, evaluerMenaces, systemeLePlusProche } from "../nhc/menace";
import type { PositionsPrevues } from "../nhc/positions";
import type { SystemeActif } from "../nhc/systemes";
import { estNiveau } from "../vigilance/niveaux";
import type { EtatVigilance } from "../vigilance/vigilance";
import {
  type Evenement,
  type NiveauAlerte,
  type ObservationNiveau,
  changementNiveau,
  entreesRayon,
  niveauNhc,
  niveauVigilance,
} from "./evenements";
import type { AlertePush } from "./push";
import { type ContenuNotification, contenuNotification } from "./textes";

/** Sources lues par la vérification : caches partagés en production, simulées dans les tests. */
export interface SourcesAlertes {
  flux(): Promise<EtatFlux>;
  positions(systemes: SystemeActif[]): Promise<Record<string, PositionsPrevues>>;
  vigilance(fichier: FichierVigilance): Promise<EtatVigilance>;
  alertesNhc(ile: Ile, emprise: Emprise, flux: EtatFlux): Promise<EtatAlertesNhc>;
}

/** Résultat d'un envoi par un canal (web push, e-mail). */
export interface BilanEnvoi {
  envoyes: number;
  echecs: number;
}

/** Une alerte à envoyer : le contenu court du push, et l'événement dont l'e-mail tire le sien (US-35). */
export interface Alerte extends AlertePush {
  evenement: Evenement;
}

/** Un canal de notification : envoie une alerte à un destinataire, une seule fois par alerte. */
export type Canal = (alerte: Alerte) => Promise<BilanEnvoi>;

export interface BilanVerification {
  evenements: number;
  envoyes: number;
  echecs: number;
}

/** Type de l'erreur seulement : son message peut citer une adresse ou une donnée reçue. */
function typeErreur(erreur: unknown): string {
  return erreur instanceof Error ? erreur.name : "inconnue";
}

async function lireFlux(sources: SourcesAlertes): Promise<EtatFlux> {
  try {
    return await sources.flux();
  } catch (erreur) {
    console.error(`[alertes] flux NHC illisible (${typeErreur(erreur)})`);
    return { etat: "indisponible", luLe: new Date().toISOString() };
  }
}

async function observerNiveau(
  ile: Ile,
  flux: EtatFlux,
  sources: SourcesAlertes,
  vigilances: Map<FichierVigilance, Promise<EtatVigilance>>,
  alertesNhcLues: Map<string, EtatAlertesNhc>,
): Promise<ObservationNiveau | null> {
  try {
    if (ile.alerte.source === "nhc") {
      const etat = await sources.alertesNhc(ile, ile.alerte.emprise, flux);
      alertesNhcLues.set(ile.slug, etat);
      return niveauNhc(etat);
    }
    const { fichier } = ile.alerte;
    // Saint-Martin et Saint-Barthélemy partagent un fichier : une seule lecture.
    if (!vigilances.has(fichier)) vigilances.set(fichier, sources.vigilance(fichier));
    return niveauVigilance(await (vigilances.get(fichier) as Promise<EtatVigilance>));
  } catch (erreur) {
    console.error(`[alertes] niveau de ${ile.slug} illisible (${typeErreur(erreur)})`);
    return null;
  }
}

/**
 * Mémorise le flux lu en direct comme dernière lecture réussie (US-11) : les pages le montrent, avec son
 * heure, quand le NHC ne répond plus. Une panne d'écriture n'empêche pas de vérifier les alertes.
 */
async function memoriserFlux(db: Executeur, flux: EtatFlux): Promise<void> {
  if (flux.etat !== "ok" || flux.echecLe || flux.brut === undefined) return;
  try {
    await enregistrerLecture(db, "nhc-systemes", flux.brut, flux.luLe);
  } catch (erreur) {
    console.error(`[alertes] dernière lecture du flux NHC non mémorisée (${typeErreur(erreur)})`);
  }
}

/**
 * Mémorise le niveau et les phénomènes (US-30) lus en direct de chaque fichier de vigilance (US-11),
 * jamais un niveau de secours.
 */
async function memoriserVigilances(
  db: Executeur,
  vigilances: Map<FichierVigilance, Promise<EtatVigilance>>,
  maintenant: Date,
) {
  for (const [fichier, lecture] of vigilances) {
    const etat = await lecture.catch((): EtatVigilance => ({ etat: "indisponible" }));
    if (etat.etat !== "ok" || etat.echecLe) continue;
    try {
      const { niveau, misAJour, phenomenes = [] } = etat;
      await enregistrerLecture(db, `vigilance:${fichier}`, { niveau, misAJour, phenomenes }, maintenant.toISOString());
    } catch (erreur) {
      console.error(`[alertes] dernier niveau de ${fichier} non mémorisé (${typeErreur(erreur)})`);
    }
  }
}

/** Mémorise les alertes NHC lues en direct de chaque île sans vigilance (US-11), jamais des alertes de secours. */
async function memoriserAlertesNhc(db: Executeur, alertesNhcLues: Map<string, EtatAlertesNhc>) {
  for (const [slug, etat] of alertesNhcLues) {
    if (etat.etat !== "ok" || etat.echecLe) continue;
    try {
      await enregistrerLecture(db, `alertes-nhc:${slug}`, { alertes: etat.alertes }, etat.luLe);
    } catch (erreur) {
      console.error(`[alertes] dernières alertes NHC de ${slug} non mémorisées (${typeErreur(erreur)})`);
    }
  }
}

/** Mémorise les positions prévues lues en direct de chaque système (US-11), jamais des positions de secours. */
async function memoriserPositions(db: Executeur, positions: Record<string, PositionsPrevues>, maintenant: Date) {
  for (const [id, lues] of Object.entries(positions)) {
    if (lues.echecLe) continue;
    try {
      await enregistrerLecture(db, `positions:${id}`, lues, maintenant.toISOString());
    } catch (erreur) {
      console.error(`[alertes] dernières positions de ${id} non mémorisées (${typeErreur(erreur)})`);
    }
  }
}

/**
 * Garde le nouveau niveau de vigilance dans l'historique (US-09), rattaché au système le plus proche
 * qui menace l'île. Une panne d'écriture est signalée au journal sans empêcher de prévenir.
 */
async function historiserVigilance(
  db: Executeur,
  ile: Ile,
  { niveau, misAJour }: ObservationNiveau,
  menaces: Menace<SystemeActif>[],
): Promise<void> {
  if (ile.alerte.source !== "meteo-france" || !estNiveau(niveau)) return;
  try {
    await changerNiveauVigilance(db, ile.slug, { niveau, systemeId: systemeLePlusProche(menaces), heure: misAJour });
  } catch (erreur) {
    console.error(`[alertes] historique de ${ile.slug} non enregistré (${typeErreur(erreur)})`);
  }
}

/**
 * Garde dans l'historique (US-09) toutes les alertes NHC lues en direct pour l'île, par code et par
 * système : jamais des alertes de secours ni une source indisponible, qui cloraient une alerte à tort.
 */
async function historiserAlertesNhc(db: Executeur, ile: Ile, etat: EtatAlertesNhc | undefined): Promise<void> {
  if (etat?.etat !== "ok" || etat.echecLe) return;
  try {
    const alertes = etat.alertes.map(({ code, systeme, avis }) => ({ code, systemeId: systeme.id, debut: avis.emisLe }));
    await synchroniserAlertesNhc(db, ile.slug, alertes, etat.luLe);
  } catch (erreur) {
    console.error(`[alertes] historique de ${ile.slug} non enregistré (${typeErreur(erreur)})`);
  }
}

/**
 * Garde les événements des systèmes pour l'île (US-29) : entrée et sortie du rayon (estimation Siklon),
 * changement de catégorie annoncé par le NHC. Seulement d'après le flux et les positions lus en direct ;
 * une panne d'écriture est signalée au journal sans empêcher de prévenir.
 */
async function historiserEvenements(
  db: Executeur,
  ile: Ile,
  flux: EtatFlux,
  positions: Record<string, PositionsPrevues>,
): Promise<void> {
  if (flux.etat !== "ok" || flux.echecLe) return;
  try {
    const derniers = await lireDerniersEvenements(db, ile.slug);
    await ajouterEvenements(db, evenementsAEcrire(ile, derniers, flux.systemes, positions));
  } catch (erreur) {
    console.error(`[alertes] événements des systèmes de ${ile.slug} non enregistrés (${typeErreur(erreur)})`);
  }
}

/**
 * Enregistre le niveau observé s'il diffère du dernier connu, et rend l'événement à notifier.
 * Le premier niveau connu d'une île est enregistré ; il n'est notifié que s'il y a une alerte.
 */
async function evenementNiveau(
  db: Executeur,
  ile: Ile,
  precedent: NiveauAlerte | undefined,
  observation: ObservationNiveau | null,
  menaces: Menace<SystemeActif>[],
): Promise<Evenement | null> {
  if (!observation || observation.niveau === precedent) return null;
  const ecrit = await enregistrerNiveau(db, ile.slug, precedent, observation);
  // Une autre vérification a déjà enregistré ce changement : elle prévient, pas celle-ci.
  if (!ecrit) return null;
  await historiserVigilance(db, ile, observation, menaces);
  return changementNiveau(ile, precedent, observation);
}

/** Sources surveillées : le flux NHC et chaque fichier de vigilance Météo-France. */
const SOURCES_SURVEILLEES: SourceLue[] = [
  "nhc-systemes",
  ...new Set(ILES.flatMap((ile) => (ile.alerte.source === "meteo-france" ? [ile.alerte.fichier] : []))),
].map((source) => (source === "nhc-systemes" ? source : (`vigilance:${source}` as SourceLue)));

/**
 * Signale au journal chaque source sans lecture réussie depuis plus de INTERVALLE_MAX_LECTURE_NHC_MIN
 * (US-11) : les pages montrent alors une donnée ancienne, et les alertes de cette source ne partent plus.
 */
async function surveillerLectures(db: Executeur, maintenant: Date) {
  const limite = maintenant.getTime() - INTERVALLE_MAX_LECTURE_NHC_MIN * 60_000;
  for (const source of SOURCES_SURVEILLEES) {
    try {
      const lecture = await lireDerniereLecture(db, source);
      if (lecture && Date.parse(lecture.luLe) >= limite) continue;
      console.error(`[alertes] aucune lecture réussie de ${source} depuis plus de ${INTERVALLE_MAX_LECTURE_NHC_MIN} min`);
    } catch (erreur) {
      console.error(`[alertes] dernière lecture de ${source} illisible (${typeErreur(erreur)})`);
    }
  }
}

export async function verifierAlertes(
  db: Executeur,
  sources: SourcesAlertes,
  { canaux, base, maintenant = () => new Date() }: { canaux: Canal[]; base: string; maintenant?: () => Date },
): Promise<BilanVerification> {
  const bilan: BilanVerification = { evenements: 0, envoyes: 0, echecs: 0 };
  const flux = await lireFlux(sources);
  await memoriserFlux(db, flux);
  const systemes = flux.etat === "ok" ? flux.systemes : [];
  const positions = systemes.length > 0 ? await sources.positions(systemes) : {};
  const niveaux = await lireNiveauxIles(db);
  const vigilances = new Map<FichierVigilance, Promise<EtatVigilance>>();
  const alertesNhcLues = new Map<string, EtatAlertesNhc>();

  for (const ile of ILES) {
    const { menaces } = evaluerMenaces(ile, systemes, positions);
    const evenements: Evenement[] = entreesRayon(ile, menaces);
    const observation = await observerNiveau(ile, flux, sources, vigilances, alertesNhcLues);
    await historiserAlertesNhc(db, ile, alertesNhcLues.get(ile.slug));
    await historiserEvenements(db, ile, flux, positions);
    const niveau = await evenementNiveau(db, ile, niveaux.get(ile.slug), observation, menaces);
    if (niveau) evenements.push(niveau);
    if (evenements.length === 0) continue;

    bilan.evenements += evenements.length;
    const abonnes = await destinataires(db, ile.slug);
    for (const evenement of evenements) {
      // Un contenu par langue de compte (US-10), rédigé une seule fois pour tous ceux qui la partagent.
      const contenus = new Map<Langue, ContenuNotification>();
      for (const destinataire of abonnes) {
        const { langue } = destinataire;
        const contenu = contenus.get(langue) ?? contenuNotification(evenement, base, langue);
        contenus.set(langue, contenu);
        // Chaque canal à part : une panne de l'un n'empêche pas l'autre de prévenir.
        for (const envoyer of canaux) {
          try {
            const resultat = await envoyer({ destinataire, cle: evenement.cle, contenu, evenement });
            bilan.envoyes += resultat.envoyes;
            bilan.echecs += resultat.echecs;
          } catch (erreur) {
            bilan.echecs += 1;
            console.error(`[alertes] échec d'un envoi pour ${ile.slug} (${typeErreur(erreur)})`);
          }
        }
      }
    }
  }
  const fin = maintenant();
  await memoriserVigilances(db, vigilances, fin);
  await memoriserAlertesNhc(db, alertesNhcLues);
  await memoriserPositions(db, positions, fin);
  await surveillerLectures(db, fin);
  return bilan;
}
