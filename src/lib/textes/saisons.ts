// Textes de la page « Saisons » (US-18) : bilan de la saison en cours et de la dernière saison terminée.
import { traductions } from "./traductions";

// Le NHC date ses points en UTC : les périodes restent en UTC, comme sur la fiche d'un cyclone.
const PERIODES = {
  fr: new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" }),
  en: new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
};
const LISTES = {
  fr: new Intl.ListFormat("fr-FR", { type: "conjunction" }),
  en: new Intl.ListFormat("en-GB", { type: "conjunction" }),
};

const pluriel = (n: number, un: string, plusieurs: string) => (n > 1 ? plusieurs : un);

export const SAISONS = traductions(
  {
    titreOnglet: "Saisons cycloniques · Siklon",
    description: "Bilan de la saison cyclonique en cours et de la dernière saison terminée dans l'Atlantique.",
    titre: "Saisons cycloniques",
    intro: "Tempêtes et ouragans du bassin Atlantique, comparés à la moyenne annuelle 1991-2020 publiée par la NOAA.",
    chargement: "Chargement des bilans…",
    // Livraison 3 : la ligne de l'accueil qui mène à la page.
    resume: (annee: number, enCours: boolean, tempetes: number, ouragans: number) => {
      const saison = `Saison ${annee}${enCours ? " en cours" : ""}`;
      if (tempetes === 0) return `${saison} : aucune tempête nommée${enCours ? " pour l'instant" : ""}`;
      const dont = ouragans === 0 ? "aucun ouragan" : `dont ${ouragans} ${pluriel(ouragans, "ouragan", "ouragans")}`;
      return `${saison} : ${tempetes} ${pluriel(tempetes, "tempête nommée", "tempêtes nommées")}, ${dont}`;
    },
    bilan: {
      titre: (annee: number) => `Saison ${annee}`,
      enCours: "En cours",
      terminee: "Terminée",
      compteursNom: (annee: number) => `Bilan de la saison ${annee}`,
      provisoire: "Données provisoires",
      explicationProvisoire:
        "Le NHC n'a pas encore publié cette saison dans sa base HURDAT2 : les chiffres peuvent encore changer.",
      compteurs: {
        tempetesNommees: (n: number) => pluriel(n, "tempête nommée", "tempêtes nommées"),
        ouragans: (n: number) => pluriel(n, "ouragan", "ouragans"),
        ouragansMajeurs: (n: number) => pluriel(n, "ouragan majeur", "ouragans majeurs"),
      },
      noteMajeurs: "Ouragan majeur : catégorie 3 et plus.",
      comparaison: (valeur: number, moyenne: number) => {
        const ecart = valeur - moyenne;
        if (ecart === 0) return `Autant que la moyenne (${moyenne})`;
        return `${Math.abs(ecart)} de ${ecart > 0 ? "plus" : "moins"} que la moyenne (${moyenne})`;
      },
      indisponible: (annee: number) => `Le bilan de la saison ${annee} est momentanément indisponible. Réessayez plus tard.`,
    },
    liste: {
      titre: (annee: number) => `Systèmes de la saison ${annee}`,
      aucun: "Aucune tempête nommée.",
      periode: (debut: Date, fin: Date) => PERIODES.fr.formatRange(debut, fin),
      iles: (noms: string[]) => `Près de ${LISTES.fr.format(noms)}`,
      actif: "Actif",
    },
    carte: {
      description: (annee: number, n: number) =>
        `Carte des trajectoires de la saison ${annee}, ${n} ${pluriel(n, "système nommé", "systèmes nommés")}`,
      etiquette: (nom: string, categorie: number | null) =>
        `${nom} · ${categorie === null || categorie < 1 ? "tempête" : `cat. ${categorie}`}`,
      tempete: "Tempête",
      ouragan: "Ouragan",
      majeur: "Ouragan majeur (catégorie 3 et plus)",
      omis: (n: number) => `${n} ${pluriel(n, "nom omis", "noms omis")} faute de place : voir la liste ci-dessous.`,
    },
    source: {
      hurdat2: (version: string | null) =>
        `Source : base HURDAT2 du National Hurricane Center (NHC)${version ? `, version du ${version}` : ""}.`,
      provisoire: (miseAJour: string | null) =>
        `Source : « best tracks » provisoires du National Hurricane Center (NHC)${miseAJour ? `, mis à jour le ${miseAJour}` : ""}.`,
      lienHurdat2: "Données HURDAT2 sur le site du NHC",
      lienProvisoire: "Best tracks provisoires sur le serveur du NHC",
    },
  },
  {
    titreOnglet: "Hurricane seasons · Siklon",
    description: "Summary of the current and last completed Atlantic hurricane seasons.",
    titre: "Hurricane seasons",
    intro: "Atlantic basin storms and hurricanes, compared with the 1991-2020 annual average published by NOAA.",
    chargement: "Loading the summaries…",
    resume: (annee: number, enCours: boolean, tempetes: number, ouragans: number) => {
      const saison = `${annee} season${enCours ? " so far" : ""}`;
      if (tempetes === 0) return `${saison}: no named storms${enCours ? " yet" : ""}`;
      const dont = ouragans === 0 ? "no hurricanes" : `including ${ouragans} ${pluriel(ouragans, "hurricane", "hurricanes")}`;
      return `${saison}: ${tempetes} ${pluriel(tempetes, "named storm", "named storms")}, ${dont}`;
    },
    bilan: {
      titre: (annee: number) => `${annee} season`,
      enCours: "Ongoing",
      terminee: "Ended",
      compteursNom: (annee: number) => `${annee} season summary`,
      provisoire: "Preliminary data",
      explicationProvisoire: "The NHC has not yet published this season in its HURDAT2 database: figures may still change.",
      compteurs: {
        tempetesNommees: (n: number) => pluriel(n, "named storm", "named storms"),
        ouragans: (n: number) => pluriel(n, "hurricane", "hurricanes"),
        ouragansMajeurs: (n: number) => pluriel(n, "major hurricane", "major hurricanes"),
      },
      noteMajeurs: "Major hurricane: category 3 and above.",
      comparaison: (valeur: number, moyenne: number) => {
        const ecart = valeur - moyenne;
        if (ecart === 0) return `Same as average (${moyenne})`;
        return `${Math.abs(ecart)} ${ecart > 0 ? "more" : "fewer"} than average (${moyenne})`;
      },
      indisponible: (annee: number) => `The ${annee} season summary is temporarily unavailable. Please try again later.`,
    },
    liste: {
      titre: (annee: number) => `${annee} season systems`,
      aucun: "No named storm.",
      periode: (debut: Date, fin: Date) => PERIODES.en.formatRange(debut, fin),
      iles: (noms: string[]) => `Near ${LISTES.en.format(noms)}`,
      actif: "Active",
    },
    carte: {
      description: (annee: number, n: number) =>
        `Map of the ${annee} season tracks, ${n} named ${pluriel(n, "system", "systems")}`,
      etiquette: (nom: string, categorie: number | null) =>
        `${nom} · ${categorie === null || categorie < 1 ? "storm" : `cat. ${categorie}`}`,
      tempete: "Storm",
      ouragan: "Hurricane",
      majeur: "Major hurricane (category 3 and above)",
      omis: (n: number) => `${n} ${pluriel(n, "name", "names")} left out for lack of room: see the list below.`,
    },
    source: {
      hurdat2: (version: string | null) =>
        `Source: National Hurricane Center (NHC) HURDAT2 database${version ? `, version of ${version}` : ""}.`,
      provisoire: (miseAJour: string | null) =>
        `Source: National Hurricane Center (NHC) preliminary best tracks${miseAJour ? `, updated ${miseAJour}` : ""}.`,
      lienHurdat2: "HURDAT2 data on the NHC website",
      lienProvisoire: "Preliminary best tracks on the NHC server",
    },
  },
);
