// Textes de l'accueil (carte et liste des systèmes actifs) et de la fiche d'un système (US-01, US-02).
import { traductions } from "./traductions";

// Distances de la liste (US-28) : à 10 km près, la position d'un système n'est pas plus précise.
const entierFr = new Intl.NumberFormat("fr-FR");
const entierEn = new Intl.NumberFormat("en-GB");
const aDixKm = (km: number) => Math.round(km / 10) * 10;

export const SYSTEMES = traductions(
  {
    accueil: {
      titre: "Systèmes actifs dans l'Atlantique",
      chargement: "Chargement des systèmes actifs…",
    },
    liste: {
      nom: "Systèmes actifs",
      aucun: "Aucun système actif dans l'Atlantique.",
      indisponible: "Les données du NHC sont momentanément indisponibles.",
      consultez: "Consultez",
      rejetes: (n: number) => (n === 1 ? "1 système n'a pas pu être affiché." : `${n} systèmes n'ont pas pu être affichés.`),
      avis: (numero: string, heure: string) => `Avis n° ${numero} du ${heure}`,
      prevision: (numero: string) => `Trajectoire et cône prévus : avis n° ${numero}`,
      sansPrevision: "Trajectoire et cône non disponibles pour le moment",
      distances: (ville: string) => `Distance à ${ville} · estimation Siklon`,
      distance: (km: number) => (km < 10 ? "moins de 10 km" : `${entierFr.format(aDixKm(km))} km`),
      depuis: (ville: string) => `de ${ville}`,
    },
    source: {
      dernierAvis: (heure: string, fuseau: string) => `Source : NHC, dernier avis le ${heure} (${fuseau}).`,
      fluxLu: (heure: string, fuseau: string) => `Source : NHC, flux lu le ${heure} (${fuseau}).`,
      avis: (numero: string, heure: string, fuseau: string) => `Source : NHC, avis n° ${numero} du ${heure} (${fuseau}).`,
    },
    obsolescence: (heures: number) =>
      `Données possiblement obsolètes : aucun nouvel avis du NHC depuis plus de ${heures} h.`,
    echecMiseAJour: (heure: string, fuseau: string) =>
      `La mise à jour des données du NHC a échoué. Dernière donnée connue, lue le ${heure} (${fuseau}).`,
    carte: {
      region: "Carte des systèmes actifs",
      titre: "Carte interactive des systèmes actifs",
      credits: "Afficher ou masquer les crédits de la carte",
      signaler: "Signaler une erreur sur la carte",
      echec: "La carte interactive n'a pas pu s'afficher : voici une carte simplifiée. La liste des systèmes reste à jour ci-dessous.",
      // Fiche d'un système (#206) : une seule trajectoire, et pas de liste sous la carte.
      echecFiche: "La carte interactive n'a pas pu s'afficher : voici une carte simplifiée.",
      regionSysteme: (nom: string) => `Carte de ${nom}`,
      econome: "Connexion lente ou économiseur de données : voici une carte simplifiée, plus légère.",
      simplifiee: "Carte simplifiée des systèmes actifs",
      choixIle: "Centrer la carte sur une île",
      cercle: (ville: string, km: number) => `Cercle de ${km} km autour de ${ville}`,
      repereIle: (ile: string, ville: string, km: number) => `${ile}, cercle de ${km} km autour de ${ville}`,
    },
    fiche: {
      titreOnglet: "Fiche d'un système actif · Siklon",
      // US-27 (#200) : le passage du système pour chaque île suivie (estimation Siklon).
      pourVosIles: {
        titre: "Pour vos îles",
        horsRayon: (systeme: string, km: number, ville: string, jours: number) =>
          `${systeme} ne doit pas passer à moins de ${km} km de ${ville} d'ici ${jours} jours (estimation Siklon).`,
        sansPrevision: (systeme: string) => `Trajectoire prévue de ${systeme} indisponible.`,
      },
      retour: "Carte des systèmes actifs",
      chargement: "Chargement de la fiche…",
      titre: "Fiche du système",
      introuvable: "Système introuvable",
      plusSuivi: "Ce système n'est plus suivi par le NHC, ou n'existe pas.",
      voirActifs: "Voir les systèmes actifs",
      mesures: "Intensité et déplacement",
      vent: "Vents maximaux soutenus",
      pression: "Pression centrale",
      position: "Position",
      deplacement: "Déplacement",
      nonCommuniqueNhc: "Non communiqué par le NHC",
      nonCommunique: "Non communiqué",
      stationnaire: "Stationnaire",
      vitesse: (direction: string, kmh: number) => `${direction} à ${kmh} km/h`,
      vitesseOrigine: (degres: number, mph: number) => `${degres}° à ${mph} mph`,
      origine: "Valeurs d'origine du NHC",
      noeuds: (kt: number, mph: number) => `${kt} nœuds (${mph} mph)`,
      conversion:
        "Siklon convertit ces valeurs en unités métriques ; les vents sont arrondis à 5 km/h près, comme dans les avis du NHC.",
      // Refonte G (#206) : heure de l'avis et son ancienneté sous le titre, action « Avis complet (NHC) ».
      avisNhc: (numero: string, heure: string, anciennete: string) => `Avis NHC n° ${numero} · ${heure} · ${anciennete}`,
      anciennete: (minutes: number) =>
        minutes < 60
          ? "il y a moins d'une heure"
          : minutes < 48 * 60
            ? `il y a ${Math.floor(minutes / 60)} h`
            : `il y a ${Math.floor(minutes / (24 * 60))} jours`,
      avisComplet: "Avis complet (NHC)",
      // Ajouté au nom accessible de « Avis complet (NHC) » : quel avis, et dans quelle langue.
      avisCompletDetail: (numero: string | null) => (numero ? `, avis n° ${numero}, en anglais` : ", en anglais"),
    },
  },
  {
    accueil: {
      titre: "Active systems in the Atlantic",
      chargement: "Loading active systems…",
    },
    liste: {
      nom: "Active systems",
      aucun: "No active systems in the Atlantic.",
      indisponible: "NHC data is temporarily unavailable.",
      consultez: "See",
      rejetes: (n: number) => (n === 1 ? "1 system could not be displayed." : `${n} systems could not be displayed.`),
      avis: (numero: string, heure: string) => `Advisory ${numero} issued ${heure}`,
      prevision: (numero: string) => `Forecast track and cone: advisory ${numero}`,
      sansPrevision: "Forecast track and cone not available yet",
      distances: (ville: string) => `Distance to ${ville} · Siklon estimate`,
      distance: (km: number) => (km < 10 ? "less than 10 km" : `${entierEn.format(aDixKm(km))} km`),
      depuis: (ville: string) => `from ${ville}`,
    },
    source: {
      dernierAvis: (heure: string, fuseau: string) => `Source: NHC, latest advisory ${heure} (${fuseau}).`,
      fluxLu: (heure: string, fuseau: string) => `Source: NHC, data read ${heure} (${fuseau}).`,
      avis: (numero: string, heure: string, fuseau: string) => `Source: NHC, advisory ${numero} issued ${heure} (${fuseau}).`,
    },
    obsolescence: (heures: number) => `Data may be out of date: no new NHC advisory for more than ${heures} hours.`,
    echecMiseAJour: (heure: string, fuseau: string) =>
      `The NHC data update failed. Last known data, read ${heure} (${fuseau}).`,
    carte: {
      region: "Map of active systems",
      titre: "Interactive map of active systems",
      credits: "Show or hide map credits",
      signaler: "Report an error on the map",
      echec: "The interactive map could not be displayed, so here is a simplified map. The list of systems below is still up to date.",
      echecFiche: "The interactive map could not be displayed, so here is a simplified map.",
      regionSysteme: (nom: string) => `Map of ${nom}`,
      econome: "Slow connection or data saver: here is a lighter, simplified map.",
      simplifiee: "Simplified map of active systems",
      choixIle: "Center the map on an island",
      cercle: (ville: string, km: number) => `${km} km circle around ${ville}`,
      repereIle: (ile: string, ville: string, km: number) => `${ile}, ${km} km circle around ${ville}`,
    },
    fiche: {
      titreOnglet: "Active system · Siklon",
      pourVosIles: {
        titre: "For your islands",
        horsRayon: (systeme: string, km: number, ville: string, jours: number) =>
          `${systeme} is not expected to pass within ${km} km of ${ville} in the next ${jours} days (Siklon estimate).`,
        sansPrevision: (systeme: string) => `Forecast track of ${systeme} unavailable.`,
      },
      retour: "Map of active systems",
      chargement: "Loading system details…",
      titre: "System details",
      introuvable: "System not found",
      plusSuivi: "This system is no longer tracked by the NHC, or does not exist.",
      voirActifs: "See active systems",
      mesures: "Intensity and movement",
      vent: "Maximum sustained winds",
      pression: "Central pressure",
      position: "Position",
      deplacement: "Movement",
      nonCommuniqueNhc: "Not provided by the NHC",
      nonCommunique: "Not provided",
      stationnaire: "Stationary",
      vitesse: (direction: string, kmh: number) => `${direction} at ${kmh} km/h`,
      vitesseOrigine: (degres: number, mph: number) => `${degres}° at ${mph} mph`,
      origine: "Original NHC values",
      noeuds: (kt: number, mph: number) => `${kt} knots (${mph} mph)`,
      conversion:
        "Siklon converts these values to metric units; winds are rounded to the nearest 5 km/h, as in NHC advisories.",
      avisNhc: (numero: string, heure: string, anciennete: string) => `NHC advisory ${numero} · ${heure} · ${anciennete}`,
      anciennete: (minutes: number) =>
        minutes < 60
          ? "less than an hour ago"
          : minutes < 48 * 60
            ? `${Math.floor(minutes / 60)} h ago`
            : `${Math.floor(minutes / (24 * 60))} days ago`,
      avisComplet: "Full advisory (NHC)",
      avisCompletDetail: (numero: string | null) => (numero ? `, advisory ${numero}` : ""),
    },
  },
);
