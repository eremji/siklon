// Textes communs à toutes les pages : navigation, pied de page, mention officielle, métadonnées, 404.
import { traductions } from "./traductions";

export const COMMUN = traductions(
  {
    description: "Suivi des cyclones tropicaux pour les Antilles.",
    mention: "Siklon ne remplace pas les consignes officielles. Suivez les autorités locales.",
    evitement: "Aller au contenu",
    navigation: { nom: "Navigation principale", accueil: "Accueil", carte: "Carte", alertes: "Alertes", compte: "Compte" },
    pied: { confidentialite: "Confidentialité" },
    theme: {
      titre: "Thème",
      explication: "Veilleuse : noir pur, ménage les yeux et la batterie.",
      choix: { auto: "Auto", light: "Clair", dark: "Veilleuse" },
    },
    introuvable: {
      titreOnglet: "Page introuvable · Siklon",
      titre: "Page introuvable",
      explication: "Cette adresse ne mène à aucune page de Siklon.",
      retour: "Voir les systèmes actifs",
    },
  },
  {
    description: "Tropical cyclone tracking for the Caribbean.",
    mention: "Siklon does not replace official instructions. Follow local authorities.",
    evitement: "Skip to content",
    navigation: { nom: "Main navigation", accueil: "Home", carte: "Map", alertes: "Alerts", compte: "Account" },
    pied: { confidentialite: "Privacy" },
    theme: {
      titre: "Theme",
      explication: "Night: pure black, easy on the eyes and the battery.",
      choix: { auto: "Auto", light: "Light", dark: "Night" },
    },
    introuvable: {
      titreOnglet: "Page not found · Siklon",
      titre: "Page not found",
      explication: "This address does not lead to any Siklon page.",
      retour: "View active systems",
    },
  },
);
