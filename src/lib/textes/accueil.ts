// Textes de l'onglet Accueil (US-24, #197) : bloc de consigne de l'île, choix de l'île, saison.
import { traductions } from "./traductions";

export const ACCUEIL = traductions(
  {
    consigne: {
      autorites: "Suivez les consignes des autorités.",
      aucuneNhc: "Pas d'alerte en cours.",
      veille: "Conditions possibles : préparez-vous.",
      avertissement: "Conditions attendues : protégez-vous.",
    },
    choix: {
      titre: "Votre île",
      explication: "Choisissez votre île : Siklon la retiendra sur ce téléphone, sans compte.",
      champ: "Île",
      valider: "Afficher cette île",
      changer: "Changer d'île",
    },
    calme: {
      titre: "Rien à signaler",
      explication: "Aucun système actif dans l'Atlantique.",
      verification: (heure: string, fuseau: string) => `Dernière vérification NHC : ${heure} (${fuseau}).`,
      enSaison: "Saison cyclonique en cours : vérifiez votre kit.",
      horsSaison: "La saison reprend le 1er juin : préparez votre kit.",
      kit: "Ma checklist",
    },
    /** US-26 (#199) : l'écran d'action en vigilance rouge ou violette. */
    action: {
      gestes: "Gestes à faire maintenant",
      voirTout: (nombre: number) => `Voir les ${nombre} gestes`,
    },
    carte: "Voir la carte des systèmes actifs",
    chargement: "Chargement de votre île…",
  },
  {
    consigne: {
      autorites: "Follow the instructions of the authorities.",
      aucuneNhc: "No alert in effect.",
      veille: "Conditions possible: get prepared.",
      avertissement: "Conditions expected: protect yourself.",
    },
    choix: {
      titre: "Your island",
      explication: "Choose your island: Siklon will remember it on this phone, no account needed.",
      champ: "Island",
      valider: "Show this island",
      changer: "Change island",
    },
    calme: {
      titre: "Nothing to report",
      explication: "No active systems in the Atlantic.",
      verification: (heure: string, fuseau: string) => `Last NHC check: ${heure} (${fuseau}).`,
      enSaison: "Hurricane season is under way: check your kit.",
      horsSaison: "The season starts again on June 1: get your kit ready.",
      kit: "My checklist",
    },
    action: {
      gestes: "What to do now",
      voirTout: (nombre: number) => `See all ${nombre} actions`,
    },
    carte: "See the map of active systems",
    chargement: "Loading your island…",
  },
);
