// Textes de la section « Phénomènes en vigilance » de la page d'une île (US-30). En anglais, les
// moments suivent l'ordre anglais (« 9 am this morning ») ; le terme d'origine français n'est pas repris.
import type { Phenomene } from "@/lib/vigilance/phenomenes";
import type { Niveau } from "@/lib/vigilance/niveaux";
import { traductions } from "./traductions";

type Moment = (heure: string) => string;

export const PHENOMENES_TEXTES = traductions<{
  titre: string;
  noms: Record<Phenomene, string>;
  couleurs: Record<Niveau, string>;
  /** `date` : `quand` est une date (« 9 novembre 9 h »), qui prend un article en français. */
  depuis: (couleur: string, quand: string, date: boolean) => string;
  aPartirDe: (couleur: string, quand: string, date: boolean) => string;
  heure: (heures: number, minutes: number) => string;
  aujourdhui: Record<"nuit" | "matin" | "apresMidi" | "soir", Moment>;
  hier: Moment;
  demain: Moment;
  jour: (jour: string, heure: string) => string;
  date: (jour: number, mois: string, heure: string) => string;
  jours: readonly string[];
  mois: readonly string[];
}>(
  {
    titre: "Phénomènes en vigilance",
    noms: { vent: "Vent", "pluie-orages": "Pluie et orages", "vagues-submersion": "Vagues et submersion", cyclone: "Cyclone" },
    couleurs: { vert: "vert", jaune: "jaune", orange: "orange", rouge: "rouge", violet: "violet", gris: "gris" },
    depuis: (couleur, quand, date) => `${couleur} depuis ${date ? "le " : ""}${quand}`,
    aPartirDe: (couleur, quand, date) => `${couleur} à partir ${date ? "du" : "de"} ${quand}`,
    heure: (heures, minutes) => (minutes ? `${heures} h ${String(minutes).padStart(2, "0")}` : `${heures} h`),
    aujourdhui: {
      nuit: (h) => `cette nuit ${h}`,
      matin: (h) => `ce matin ${h}`,
      apresMidi: (h) => `cet après-midi ${h}`,
      soir: (h) => `ce soir ${h}`,
    },
    hier: (h) => `hier ${h}`,
    demain: (h) => `demain ${h}`,
    jour: (jour, h) => `${jour} ${h}`,
    date: (jour, mois, h) => `${jour} ${mois} ${h}`,
    jours: ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"],
    mois: ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"],
  },
  {
    titre: "Phenomena under vigilance",
    noms: { vent: "Wind", "pluie-orages": "Rain and thunderstorms", "vagues-submersion": "Waves and storm surge", cyclone: "Cyclone" },
    couleurs: { vert: "green", jaune: "yellow", orange: "orange", rouge: "red", violet: "purple", gris: "grey" },
    depuis: (couleur, quand) => `${couleur} since ${quand}`,
    aPartirDe: (couleur, quand) => `${couleur} from ${quand}`,
    heure: (heures, minutes) => {
      const h12 = heures % 12 === 0 ? 12 : heures % 12;
      return `${h12}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""} ${heures < 12 ? "am" : "pm"}`;
    },
    aujourdhui: {
      nuit: (h) => `${h} today`,
      matin: (h) => `${h} this morning`,
      apresMidi: (h) => `${h} this afternoon`,
      soir: (h) => `${h} this evening`,
    },
    hier: (h) => `${h} yesterday`,
    demain: (h) => `${h} tomorrow`,
    jour: (jour, h) => `${h} ${jour}`,
    date: (jour, mois, h) => `${h} on ${jour} ${mois}`,
    jours: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    mois: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  },
);
