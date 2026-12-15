// Textes du fil de ce qui a changé (US-29, #202) : une phrase par début ou fin d'alerte enregistrée.
import { traductions } from "./traductions";

const minuscule = (texte: string) => texte.charAt(0).toLowerCase() + texte.slice(1);

export const FIL = traductions(
  {
    titre: "Ce qui a changé",
    sources: { "meteo-france": "Météo-France", nhc: "NHC" },
    /** libelle : « Vigilance orange ». */
    vigilance: (ile: string, libelle: string) => `${ile} en ${minuscule(libelle)}`,
    finVigilance: (ile: string, libelle: string) => `${ile} : fin de la ${minuscule(libelle)}`,
    /** libelle : « Veille d'ouragan » ; origine : « Hurricane Watch ». */
    alerteNhc: (ile: string, libelle: string, origine: string) => `${ile} : ${minuscule(libelle)} (${origine})`,
    finAlerteNhc: (ile: string, libelle: string, origine: string, nature: "veille" | "avertissement") =>
      `${ile} : fin ${nature === "veille" ? "de la " : "de l'"}${minuscule(libelle)} (${origine})`,
    ligneSource: (source: string, heure: string) => `${source} · ${heure}`,
    heures: (fuseau: string) => `Heures : ${fuseau}.`,
  },
  {
    titre: "What changed",
    sources: { "meteo-france": "Météo-France", nhc: "NHC" },
    vigilance: (ile: string, libelle: string) => `${ile}: ${minuscule(libelle)}`,
    finVigilance: (ile: string, libelle: string) => `${ile}: ${minuscule(libelle)} ended`,
    alerteNhc: (ile: string, _libelle: string, origine: string) => `${ile}: ${origine}`,
    finAlerteNhc: (ile: string, _libelle: string, origine: string) => `${ile}: ${origine} ended`,
    ligneSource: (source: string, heure: string) => `${source} · ${heure}`,
    heures: (fuseau: string) => `Times: ${fuseau}.`,
  },
);
