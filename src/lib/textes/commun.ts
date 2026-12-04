// Textes communs à toutes les pages : navigation, pied de page, mention officielle, métadonnées, 404.
import { traductions } from "./traductions";

export const COMMUN = traductions(
  {
    description: "Suivi des cyclones tropicaux pour les Antilles.",
    mention: "Siklon ne remplace pas les consignes officielles. Suivez les autorités locales.",
    evitement: "Aller au contenu",
    navigation: { nom: "Navigation principale", carte: "Carte", monIle: "Mon île", compte: "Compte" },
    pied: { confidentialite: "Confidentialité" },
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
    navigation: { nom: "Main navigation", carte: "Map", monIle: "My island", compte: "Account" },
    pied: { confidentialite: "Privacy" },
    introuvable: {
      titreOnglet: "Page not found · Siklon",
      titre: "Page not found",
      explication: "This address does not lead to any Siklon page.",
      retour: "View active systems",
    },
  },
);
