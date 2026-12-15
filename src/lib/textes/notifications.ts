// Textes des alertes envoyées par web push et par e-mail (US-07), dans la langue du compte (US-10).
// Libellés officiels comme sur la page Alerte : en anglais, la vigilance garde son terme d'origine
// français ; le NHC, son terme seul. Ton G (#207, textes validés le 2026-12-15) : le fait d'abord,
// « Estimation Siklon » en toutes lettres.
import { traductions } from "./traductions";

export const NOTIFICATIONS = traductions(
  {
    rayon: {
      titre: (ile: string, systeme: string, km: number) => `${ile} : ${systeme} à moins de ${km} km`,
      conseil:
        "C'est le moment de se préparer : pour un cyclone de taille moyenne, cette alerte arrive avant les vents de tempête.",
      passage: (heure: string, distance: string) => `Au plus près : ${heure}, à ${distance}.`,
      avis: (numero: string, heure: string) => `Estimation Siklon d'après l'avis NHC n° ${numero} du ${heure}.`,
    },
    vigilance: {
      // `origine` : terme français de Météo-France, cité seulement en anglais.
      titre: (ile: string, _origine: string, libelle: string) => `${ile} : ${libelle}`,
      corps: (consigne: string, _origine: string, precedent: string, libelle: string, heure: string) =>
        `${consigne}. Météo-France passe l'île de la ${precedent} à la ${libelle}. Mise à jour du ${heure}.`,
    },
    nhc: {
      titre: (ile: string, libelle: string, origine: string) => `${ile} : ${libelle} (${origine})`,
      corps: (libelle: string, origine: string, avertissement: boolean, heure: string) =>
        `${libelle} (${origine}) du NHC pour l'île : ` +
        `${avertissement ? "conditions attendues" : "conditions possibles"}. Avis du ${heure}.`,
      finTitre: (ile: string) => `${ile} : fin des veilles et avertissements`,
      finCorps: (heure: string) => `Plus aucune veille ni aucun avertissement du NHC pour l'île. Lu le ${heure}.`,
    },
    push: { source: (nom: string) => `Source : ${nom}.` },
    email: {
      ligne: (libelle: string, valeur: string) => `${libelle} : ${valeur}`,
      source: "Source",
      fiche: "Voir la fiche",
      compte: "Gérer vos alertes",
    },
  },
  {
    rayon: {
      titre: (ile: string, systeme: string, km: number) => `${ile}: ${systeme} within ${km} km`,
      conseil:
        "Now is the time to get prepared: for an average-sized cyclone, this alert comes before tropical-storm-force winds.",
      passage: (heure: string, distance: string) => `Closest approach: ${heure}, ${distance} away.`,
      avis: (numero: string, heure: string) => `Siklon estimate based on NHC advisory ${numero} issued ${heure}.`,
    },
    vigilance: {
      titre: (ile: string, origine: string, libelle: string) => `${ile}: ${libelle} (${origine})`,
      corps: (consigne: string, origine: string, precedent: string, libelle: string, heure: string) =>
        `${consigne} (${origine}). Météo-France has moved the island from ${precedent} to ${libelle}. Updated ${heure}.`,
    },
    nhc: {
      titre: (ile: string, _libelle: string, origine: string) => `${ile}: ${origine}`,
      corps: (_libelle: string, origine: string, avertissement: boolean, heure: string) =>
        `${origine} from the NHC for the island: ` +
        `${avertissement ? "conditions expected" : "conditions possible"}. Advisory issued ${heure}.`,
      finTitre: (ile: string) => `${ile}: watches and warnings discontinued`,
      finCorps: (heure: string) => `No NHC watch or warning remains in effect for the island. Read ${heure}.`,
    },
    push: { source: (nom: string) => `Source: ${nom}.` },
    email: {
      ligne: (libelle: string, valeur: string) => `${libelle}: ${valeur}`,
      source: "Source",
      fiche: "View details",
      compte: "Manage your alerts",
    },
  },
);
