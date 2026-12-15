// Textes de l'onglet Accueil (US-24, #197) : bloc de consigne de l'île, choix de l'île, saison.
import { traductions } from "./traductions";

export const ACCUEIL = traductions(
  {
    consigne: {
      autorites: "Suivez les consignes des autorités.",
      aucuneNhc: "Pas d'alerte en cours.",
      veille: "Conditions possibles : préparez-vous.",
      // US-27 (#200) : pas de vigilance Météo-France pour ces îles, la consigne renvoie à leurs autorités.
      avertissement: (ile?: string) =>
        ile ? `Conditions attendues : suivez les consignes des autorités de ${ile}.` : "Conditions attendues : suivez les consignes des autorités.",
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
    /** US-25 (#198) : à la place du lien, le système le plus proche de l'île en tête. */
    systemes: {
      aussi: (km: number, ville: string, noms: string) => `Aussi à moins de ${km} km de ${ville} : ${noms}.`,
      horsRayon: (km: number, ville: string, jours: number) =>
        `Aucun système ne doit passer à moins de ${km} km de ${ville} d'ici ${jours} jours (estimation Siklon).`,
      horsRayonIncomplet: (km: number, ville: string, jours: number) =>
        `Aucun système dont la prévision est disponible ne doit passer à moins de ${km} km de ${ville} d'ici ${jours} jours (estimation Siklon).`,
    },
    // US-27 (#200) : les îles suivies après la plus grave, en lignes compactes.
    autres: {
      titre: "Vos autres îles",
      parGravite: "par gravité",
      ordre:
        "Ordre proposé par Siklon selon la gravité de chaque alerte : ce n'est pas une équivalence officielle entre Météo-France et le NHC.",
      estimation: (avis: string) => `Estimation Siklon, avis NHC n° ${avis}.`,
    },
    carte: "Voir la carte des systèmes actifs",
    chargement: "Chargement de votre île…",
  },
  {
    consigne: {
      autorites: "Follow the instructions of the authorities.",
      aucuneNhc: "No alert in effect.",
      veille: "Conditions possible: get prepared.",
      avertissement: (ile?: string) =>
        ile ? `Conditions expected: follow the instructions of the authorities of ${ile}.` : "Conditions expected: follow the instructions of the authorities.",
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
    systemes: {
      aussi: (km: number, ville: string, noms: string) => `Also within ${km} km of ${ville}: ${noms}.`,
      horsRayon: (km: number, ville: string, jours: number) =>
        `No system is expected to pass within ${km} km of ${ville} in the next ${jours} days (Siklon estimate).`,
      horsRayonIncomplet: (km: number, ville: string, jours: number) =>
        `No system with an available forecast is expected to pass within ${km} km of ${ville} in the next ${jours} days (Siklon estimate).`,
    },
    autres: {
      titre: "Your other islands",
      parGravite: "by severity",
      ordre:
        "Order suggested by Siklon from the severity of each alert: it is not an official equivalence between Météo-France and the NHC.",
      estimation: (avis: string) => `Siklon estimate, NHC advisory ${avis}.`,
    },
    carte: "See the map of active systems",
    chargement: "Loading your island…",
  },
);
