// Textes du passage dit en mots (US-25, #198) : chronologie, heure exacte, incertitude et avis d'origine.
import { traductions } from "./traductions";

export const PASSAGE = traductions(
  {
    estimation: (ile: string) => `Estimation Siklon · ${ile}`,
    passera: (systeme: string, moment: string, distance: string, direction: string, ville: string) =>
      `${systeme} passera au plus près ${moment}, ${distance} ${direction} de ${ville}.`,
    seloigne: (systeme: string, ville: string) => `${systeme} s'éloigne de ${ville}.`,
    chronologie: (systeme: string) => `Chronologie du passage de ${systeme}`,
    maintenant: "Maintenant",
    approche: (systeme: string, km: number) => `${systeme} s'approche à moins de ${km} km`,
    estA: (systeme: string, distance: string) => `${systeme} est à ${distance}`,
    plusPres: (distance: string, direction: string) => `Au plus près, ${distance} ${direction}`,
    eloignement: (km: number) => `Il s'éloigne à plus de ${km} km`,
    eloigne: (systeme: string, km: number) => `${systeme} s'éloigne, à plus de ${km} km`,
    exacte: (heure: string, distance: string, ville: string) => `Au plus près : ${heure} · ${distance} de ${ville}`,
    incertitude: "La trajectoire peut encore changer de plusieurs dizaines de kilomètres.",
    avis: (numero: string, heure: string) => `D'après l'avis NHC n° ${numero} du ${heure} (heure locale).`,
  },
  {
    estimation: (ile: string) => `Siklon estimate · ${ile}`,
    passera: (systeme: string, moment: string, distance: string, direction: string, ville: string) =>
      `${systeme} will pass closest ${moment}, ${distance} ${direction} of ${ville}.`,
    seloigne: (systeme: string, ville: string) => `${systeme} is moving away from ${ville}.`,
    chronologie: (systeme: string) => `Timeline of ${systeme}'s passage`,
    maintenant: "Now",
    approche: (systeme: string, km: number) => `${systeme} comes within ${km} km`,
    estA: (systeme: string, distance: string) => `${systeme} is ${distance} away`,
    plusPres: (distance: string, direction: string) => `Closest approach, ${distance} ${direction}`,
    eloignement: (km: number) => `It moves more than ${km} km away`,
    eloigne: (systeme: string, km: number) => `${systeme} is moving away, more than ${km} km off`,
    exacte: (heure: string, distance: string, ville: string) => `Closest: ${heure} · ${distance} from ${ville}`,
    incertitude: "The track can still shift by several tens of kilometers.",
    avis: (numero: string, heure: string) => `Based on NHC advisory ${numero} issued ${heure} (local time).`,
  },
);
