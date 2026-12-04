// Textes de la chronologie des alertes d'un système (US-09).
import { traductions } from "./traductions";

export const CHRONOLOGIE = traductions(
  {
    titre: "Chronologie des alertes",
    chargement: "Chargement de l'historique des alertes…",
    couverture: "Enregistrées par Siklon depuis le 4 décembre 2026 : les alertes antérieures ne sont pas couvertes.",
    aucune: "Aucune alerte enregistrée pour ce système.",
    indisponible: "L'historique des alertes est momentanément indisponible.",
    close: (debut: string, fin: string) => `Du ${debut} au ${fin}`,
    enCours: (debut: string) => `Depuis le ${debut}, en cours`,
    duree: (duree: string) => `Durée : ${duree}`,
    dureeEnCours: (duree: string) => `Durée jusqu'ici : ${duree}`,
    sources: { "meteo-france": "Source : vigilance Météo-France", nhc: "Source : NHC" },
    heures: (luLe: string, fuseau: string) =>
      `Historique lu le ${luLe} (${fuseau}), comme toutes les heures ci-dessus. Début : heure du bulletin Météo-France ou de l'avis NHC ; fin : bulletin suivant, ou première lecture du NHC sans l'alerte.`,
  },
  {
    titre: "Alert timeline",
    chargement: "Loading the alert history…",
    couverture: "Recorded by Siklon since 4 December 2026: earlier alerts are not covered.",
    aucune: "No alert recorded for this system.",
    indisponible: "The alert history is temporarily unavailable.",
    close: (debut: string, fin: string) => `From ${debut} to ${fin}`,
    enCours: (debut: string) => `Since ${debut}, ongoing`,
    duree: (duree: string) => `Duration: ${duree}`,
    dureeEnCours: (duree: string) => `Duration so far: ${duree}`,
    sources: { "meteo-france": "Source: Météo-France vigilance", nhc: "Source: NHC" },
    heures: (luLe: string, fuseau: string) =>
      `History read on ${luLe} (${fuseau}), like all times above. Start: time of the Météo-France bulletin or NHC advisory; end: next bulletin, or first NHC reading without the alert.`,
  },
);
