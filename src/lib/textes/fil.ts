// Textes du fil de ce qui a changé (US-29, #202) : une phrase par début ou fin d'alerte enregistrée,
// par changement de catégorie annoncé par le NHC et par estimation Siklon d'entrée ou de sortie du rayon.
import { RADIUS_WATCH_KM } from "../constantes";
import { traductions } from "./traductions";

const minuscule = (texte: string) => texte.charAt(0).toLowerCase() + texte.slice(1);

// Îles dont le nom prend un article (« la Martinique », « the Dominican Republic ») ; les autres n'en ont pas.
const AVEC_LA = new Set(["guadeloupe", "martinique", "dominique", "barbade", "jamaique", "republique-dominicaine"]);
const AVEC_THE = new Set(["republique-dominicaine"]);

export const FIL = traductions(
  {
    titre: "Ce qui a changé",
    sources: { "meteo-france": "Météo-France", nhc: "NHC", siklon: "Estimation Siklon" },
    /** Livraison 3 : stade annoncé par un avis du NHC (« tempête tropicale »). */
    categorie: (ile: string, systeme: string, stade: string, avis: string) => `${ile} : ${systeme} devient ${minuscule(stade)} (avis n° ${avis})`,
    ouragan: (categorie: string) => `Ouragan de catégorie ${categorie}`,
    entreeRayon: (ile: string, systeme: string, avis: string) =>
      `${ile} : ${systeme} devrait passer à moins de ${RADIUS_WATCH_KM} km (avis NHC n° ${avis})`,
    sortieRayon: (ile: string, systeme: string, avis: string) =>
      `${ile} : ${systeme} ne devrait plus passer à moins de ${RADIUS_WATCH_KM} km (avis NHC n° ${avis})`,
    /** libelle : « Vigilance orange ». */
    vigilance: (ile: string, libelle: string) => `${ile} en ${minuscule(libelle)}`,
    finVigilance: (ile: string, libelle: string) => `${ile} : fin de la ${minuscule(libelle)}`,
    /** libelle : « Veille d'ouragan » ; origine : « Hurricane Watch ». */
    alerteNhc: (ile: string, libelle: string, origine: string) => `${ile} : ${minuscule(libelle)} (${origine})`,
    finAlerteNhc: (ile: string, libelle: string, origine: string, nature: "veille" | "avertissement") =>
      `${ile} : fin ${nature === "veille" ? "de la " : "de l'"}${minuscule(libelle)} (${origine})`,
    ligneSource: (source: string, heure: string) => `${source} · ${heure}`,
    heures: (fuseau: string) => `Heures : ${fuseau}.`,
    toutLeFil: "Tout le fil",
    onglet: {
      titre: "Alertes",
      description: "Ce qui a changé pour vos îles, du plus récent au plus ancien : vigilance Météo-France, avis du NHC et estimations Siklon.",
      chargement: "Chargement du fil…",
      filtres: "Filtrer le fil",
      tout: "Tout",
      liste: "Changements",
      aucun: "Aucun changement enregistré pour vos îles.",
      indisponible: "L'historique des alertes est momentanément indisponible.",
      sansIle: "Choisissez votre île sur l'accueil pour suivre ce qui change pour elle.",
      choisir: "Choisir mon île",
      horsSuivi: (slug: string, nom: string) => `Vous ne suivez pas ${AVEC_LA.has(slug) ? "la " : ""}${nom}.`,
    },
  },
  {
    titre: "What changed",
    sources: { "meteo-france": "Météo-France", nhc: "NHC", siklon: "Siklon estimate" },
    categorie: (ile: string, systeme: string, stade: string, avis: string) =>
      `${ile}: ${systeme} becomes ${stade.startsWith("Category") ? stade : minuscule(stade)} (advisory ${avis})`,
    ouragan: (categorie: string) => `Category ${categorie} hurricane`,
    entreeRayon: (ile: string, systeme: string, avis: string) => `${ile}: ${systeme} expected within ${RADIUS_WATCH_KM} km (NHC advisory ${avis})`,
    sortieRayon: (ile: string, systeme: string, avis: string) =>
      `${ile}: ${systeme} no longer expected within ${RADIUS_WATCH_KM} km (NHC advisory ${avis})`,
    vigilance: (ile: string, libelle: string) => `${ile}: ${minuscule(libelle)}`,
    finVigilance: (ile: string, libelle: string) => `${ile}: ${minuscule(libelle)} ended`,
    alerteNhc: (ile: string, _libelle: string, origine: string) => `${ile}: ${origine}`,
    finAlerteNhc: (ile: string, _libelle: string, origine: string) => `${ile}: ${origine} ended`,
    ligneSource: (source: string, heure: string) => `${source} · ${heure}`,
    heures: (fuseau: string) => `Times: ${fuseau}.`,
    toutLeFil: "All changes",
    onglet: {
      titre: "Alerts",
      description: "What changed for your islands, newest first: Météo-France vigilance, NHC advisories and Siklon estimates.",
      chargement: "Loading the feed…",
      filtres: "Filter the feed",
      tout: "All",
      liste: "Changes",
      aucun: "No change recorded for your islands.",
      indisponible: "The alert history is temporarily unavailable.",
      sansIle: "Choose your island on the home screen to follow what changes for it.",
      choisir: "Choose my island",
      horsSuivi: (slug: string, nom: string) => `You don't follow ${AVEC_THE.has(slug) ? "the " : ""}${nom}.`,
    },
  },
);
