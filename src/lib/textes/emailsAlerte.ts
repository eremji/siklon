// Textes des e-mails d'alerte (US-35), dans la langue du compte (US-10). Le fait d'abord dans le sujet, la
// consigne en grand, chaque heure avec son fuseau. Les notifications push gardent leurs textes (notifications.ts).
import { traductions } from "./traductions";

export const EMAILS_ALERTE = traductions(
  {
    ligne: (libelle: string, valeur: string) => `${libelle} : ${valeur}`,
    source: "Source",
    compte: "Gérer vos alertes",
    phenomenes: "Phénomènes en vigilance",
    vigilance: {
      sujet: (ile: string, libelle: string, consigne: string) => `${ile} : ${libelle}, ${consigne}`,
      sujetFin: (ile: string, precedent: string) => `${ile} : fin de la ${precedent}`,
      /** `origine` : termes français de Météo-France, cités seulement en anglais. */
      niveau: (_origine: string, _consigneOrigine: string, libelle: string) => libelle,
      /** Libellé du niveau vert sur les sites Antilles de Météo-France. */
      vert: "Pas de vigilance particulière",
      retourAuVert: "Retour au vert",
      precedent: (libelle: string) => `L'île était en ${libelle}.`,
    },
    nhc: {
      sujet: (ile: string, libelle: string, origine: string, conditions: string) => `${ile} : ${libelle} (${origine}), ${conditions}`,
      sujetFin: (ile: string, libelle: string, _origine: string, avertissement: boolean) =>
        `${ile} : fin ${avertissement ? "de l'" : "de la "}${libelle}`,
      conditions: { avertissement: "Conditions attendues", veille: "Conditions possibles" },
      niveau: (libelle: string, origine: string) => `${libelle} (${origine})`,
      fin: "Plus d'alerte en cours",
      aucune: "Ni veille ni avertissement du NHC",
      precedent: (_origine: string, libelle: string) => `L'île était sous ${libelle}.`,
      sansPrecedent: "L'île n'avait ni veille ni avertissement du NHC.",
      lecture: (heure: string) => `lu par Siklon : ${heure}`,
    },
    rayon: {
      sujet: (ile: string, description: string, nom: string, km: number) => `${ile} : ${description} ${nom} à moins de ${km} km`,
      // Espace insécable : « km » ne passe pas seul à la ligne dans le titre du bandeau.
      titre: (nom: string, km: number) => `${nom} à moins de ${km}\u00a0km`,
      estimation: "Estimation Siklon",
      passage: (heure: string, distance: string) => `Au plus près : ${heure}, à ${distance}.`,
      avis: (numero: string, heure: string) => `avis n° ${numero}, ${heure}`,
    },
    boutons: {
      alerte: "Voir quoi faire",
      ile: (nom: string) => `Voir ${nom}`,
      systeme: (nom: string) => `Voir la fiche de ${nom}`,
    },
  },
  {
    ligne: (libelle: string, valeur: string) => `${libelle}: ${valeur}`,
    source: "Source",
    compte: "Manage your alerts",
    phenomenes: "Phenomena under vigilance",
    vigilance: {
      sujet: (ile: string, libelle: string, consigne: string) => `${ile}: ${libelle}, ${consigne}`,
      sujetFin: (ile: string, precedent: string) => `${ile}: ${precedent} ended`,
      niveau: (origine: string, consigneOrigine: string, libelle: string) => `${libelle} (${origine}, ${consigneOrigine})`,
      vert: "No particular vigilance",
      retourAuVert: "Back to green",
      precedent: (libelle: string) => `The island was under ${libelle}.`,
    },
    nhc: {
      sujet: (ile: string, _libelle: string, origine: string, conditions: string) => `${ile}: ${origine}, ${conditions}`,
      sujetFin: (ile: string, _libelle: string, origine: string) => `${ile}: ${origine} ended`,
      conditions: { avertissement: "Conditions expected", veille: "Conditions possible" },
      niveau: (_libelle: string, origine: string) => origine,
      fin: "No alert in effect",
      aucune: "No NHC watch or warning",
      precedent: (origine: string) => `The island was under a ${origine}.`,
      sansPrecedent: "The island had no NHC watch or warning.",
      lecture: (heure: string) => `read by Siklon: ${heure}`,
    },
    rayon: {
      sujet: (ile: string, description: string, nom: string, km: number) => `${ile}: ${description} ${nom} within ${km} km`,
      titre: (nom: string, km: number) => `${nom} within ${km}\u00a0km`,
      estimation: "Siklon estimate",
      passage: (heure: string, distance: string) => `Closest approach: ${heure}, ${distance} away.`,
      avis: (numero: string, heure: string) => `advisory ${numero}, ${heure}`,
    },
    boutons: {
      alerte: "See what to do",
      ile: (nom: string) => `View ${nom}`,
      systeme: (nom: string) => `View ${nom}`,
    },
  },
);
