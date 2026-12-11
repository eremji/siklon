// Le passage dit en mots (US-25) : moments relatifs à l'heure des Antilles (« demain matin »),
// distances arrondies à 50 km, direction en 8 secteurs. L'heure exacte reste sur une petite ligne.
import type { Langue } from "../langues";
import type { Direction } from "./chronologie";

const MS_PAR_HEURE = 3_600_000;
const MS_PAR_JOUR = 24 * MS_PAR_HEURE;
const ARRONDI_KM = 50;

type Partie = "nuit" | "matin" | "apresMidi" | "soir";

const JOURS: Record<Langue, readonly string[]> = {
  fr: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
};

const MOMENTS: Record<
  Langue,
  {
    aujourdhui: Record<Partie, string>;
    demain: Record<Exclude<Partie, "nuit">, string>;
    nuit: (jour: string, lendemain: string) => string;
    jour: Record<Exclude<Partie, "nuit">, (jour: string) => string>;
  }
> = {
  fr: {
    aujourdhui: { nuit: "cette nuit", matin: "ce matin", apresMidi: "cet après-midi", soir: "ce soir" },
    demain: { matin: "demain matin", apresMidi: "demain après-midi", soir: "demain soir" },
    nuit: (jour, lendemain) => `dans la nuit de ${jour} à ${lendemain}`,
    jour: { matin: (j) => `${j} matin`, apresMidi: (j) => `${j} après-midi`, soir: (j) => `${j} soir` },
  },
  en: {
    aujourdhui: { nuit: "tonight", matin: "this morning", apresMidi: "this afternoon", soir: "this evening" },
    demain: { matin: "tomorrow morning", apresMidi: "tomorrow afternoon", soir: "tomorrow evening" },
    nuit: (jour) => `${jour} night`,
    jour: { matin: (j) => `${j} morning`, apresMidi: (j) => `${j} afternoon`, soir: (j) => `${j} evening` },
  },
};

/** Jour (en jours depuis l'époque) et heure de la date dans le fuseau donné. */
function jourEtHeure(date: Date, fuseau: string): { jour: number; heure: number } {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: fuseau,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    hourCycle: "h23",
  });
  const p = Object.fromEntries(format.formatToParts(date).map(({ type, value }) => [type, Number(value)]));
  return { jour: Date.UTC(p.year!, p.month! - 1, p.day!) / MS_PAR_JOUR, heure: p.hour! };
}

const partie = (heure: number): Partie => (heure < 6 ? "nuit" : heure < 12 ? "matin" : heure < 18 ? "apresMidi" : "soir");
const nomJour = (jour: number, langue: Langue) => JOURS[langue][new Date(jour * MS_PAR_JOUR).getUTCDay()]!;

/**
 * Le moment `heure` dit par rapport à `maintenant`, à l'heure locale. Une heure entre minuit et 6 h
 * appartient à la nuit qui suit la veille : jeudi après-midi, vendredi 3 h se dit « cette nuit ».
 */
export function momentEnMots(heure: string, maintenant: Date, fuseau: string, langue: Langue): string {
  const textes = MOMENTS[langue];
  const moment = jourEtHeure(new Date(heure), fuseau);
  const actuel = jourEtHeure(maintenant, fuseau);
  const quand = partie(moment.heure);
  if (quand === "nuit") {
    const nuit = moment.jour - 1;
    const nuitActuelle = partie(actuel.heure) === "nuit" ? actuel.jour - 1 : actuel.jour;
    if (nuit <= nuitActuelle) return textes.aujourdhui.nuit;
    return textes.nuit(nomJour(nuit, langue), nomJour(nuit + 1, langue));
  }
  const ecart = moment.jour - actuel.jour;
  if (ecart <= 0) return textes.aujourdhui[quand];
  if (ecart === 1) return textes.demain[quand];
  return textes.jour[quand](nomJour(moment.jour, langue));
}

/** Distance arrondie à 50 km (« autour de 200 km ») ; « moins de 50 km » en dessous. */
export function distanceEnMots(km: number, langue: Langue): string {
  const arrondie = Math.round(km / ARRONDI_KM) * ARRONDI_KM;
  if (km < ARRONDI_KM) return langue === "fr" ? `moins de ${ARRONDI_KM} km` : `less than ${ARRONDI_KM} km`;
  return langue === "fr" ? `autour de ${arrondie} km` : `about ${arrondie} km`;
}

/** Distance du moment, arrondie aux 50 km supérieurs (« moins de 250 km »). */
export function distanceMaxEnMots(km: number, langue: Langue): string {
  const plafond = Math.max(ARRONDI_KM, Math.ceil(km / ARRONDI_KM) * ARRONDI_KM);
  return langue === "fr" ? `moins de ${plafond} km` : `less than ${plafond} km`;
}

const DIRECTIONS: Record<Langue, Record<Direction, string>> = {
  fr: {
    nord: "au nord",
    "nord-est": "au nord-est",
    est: "à l'est",
    "sud-est": "au sud-est",
    sud: "au sud",
    "sud-ouest": "au sud-ouest",
    ouest: "à l'ouest",
    "nord-ouest": "au nord-ouest",
  },
  en: {
    nord: "to the north",
    "nord-est": "to the northeast",
    est: "to the east",
    "sud-est": "to the southeast",
    sud: "to the south",
    "sud-ouest": "to the southwest",
    ouest: "to the west",
    "nord-ouest": "to the northwest",
  },
};

export function directionEnMots(direction: Direction, langue: Langue): string {
  return DIRECTIONS[langue][direction];
}

/** Heure du passage, arrondie à l'heure, avec le jour : « vendredi 11 sept. vers 3 h ». */
export function heureExacte(heure: string, fuseau: string, langue: Langue): string {
  const arrondie = new Date(Math.round(Date.parse(heure) / MS_PAR_HEURE) * MS_PAR_HEURE);
  const format = new Intl.DateTimeFormat(langue === "fr" ? "fr-FR" : "en-GB", {
    timeZone: fuseau,
    weekday: "long",
    day: "numeric",
    month: "short",
    hour: "numeric",
    hourCycle: langue === "fr" ? "h23" : "h12",
  });
  const p = Object.fromEntries(format.formatToParts(arrondie).map(({ type, value }) => [type, value]));
  return langue === "fr"
    ? `${p.weekday} ${p.day} ${p.month} vers ${Number(p.hour)} h`
    : `${p.weekday} ${p.day} ${p.month} around ${p.hour} ${p.dayPeriod}`;
}
