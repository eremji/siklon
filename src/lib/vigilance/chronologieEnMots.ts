// Chronologie d'un phénomène en vigilance dite en mots (US-30) : « Jaune depuis ce matin 9 h, orange à
// partir de demain 6 h ». Heure locale de l'île ; l'étape en cours, puis les étapes à venir.
import type { Langue } from "@/lib/langues";
import { PHENOMENES_TEXTES } from "@/lib/textes/phenomenes";
import type { EtapeVigilance } from "./phenomenes";

const MS_PAR_JOUR = 86_400_000;
const JOURS_EN_NOM = 6;

interface Local {
  /** Jours depuis l'époque, dans le fuseau. */
  jour: number;
  mois: number;
  date: number;
  heures: number;
  minutes: number;
}

function local(instant: Date, fuseau: string): Local {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: fuseau,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  });
  const p = Object.fromEntries(format.formatToParts(instant).map(({ type, value }) => [type, Number(value)]));
  const [annee, mois, date] = [p.year!, p.month!, p.day!];
  return { jour: Date.UTC(annee, mois - 1, date) / MS_PAR_JOUR, mois, date, heures: p.hour!, minutes: p.minute! };
}

/** Le moment `debut` par rapport à `maintenant` : « ce matin 9 h », « demain 6 h », « jeudi 6 h », « 9 novembre 9 h ». */
function quand(debut: string, maintenant: Date, fuseau: string, langue: Langue): { texte: string; date: boolean } {
  const textes = PHENOMENES_TEXTES[langue];
  const moment = local(new Date(debut), fuseau);
  const ecart = moment.jour - local(maintenant, fuseau).jour;
  const heure = textes.heure(moment.heures, moment.minutes);
  if (ecart === 0) {
    const h = moment.heures;
    const partie = h < 6 ? "nuit" : h < 12 ? "matin" : h < 18 ? "apresMidi" : "soir";
    return { texte: textes.aujourdhui[partie](heure), date: false };
  }
  if (ecart === -1) return { texte: textes.hier(heure), date: false };
  if (ecart === 1) return { texte: textes.demain(heure), date: false };
  if (Math.abs(ecart) <= JOURS_EN_NOM) {
    return { texte: textes.jour(textes.jours[new Date(moment.jour * MS_PAR_JOUR).getUTCDay()]!, heure), date: false };
  }
  return { texte: textes.date(moment.date, textes.mois[moment.mois - 1]!, heure), date: true };
}

/** Étapes à dire : l'étape en cours (sauf verte quand une vigilance suit) et les suivantes, sans répétition. */
function etapesADire(chronologie: EtapeVigilance[], maintenant: Date): EtapeVigilance[] {
  const triees = [...chronologie].sort((a, b) => Date.parse(a.debut) - Date.parse(b.debut));
  const enCours = triees.findLastIndex((etape) => Date.parse(etape.debut) <= maintenant.getTime());
  const etapes = triees
    .slice(Math.max(enCours, 0))
    .filter((etape, i, liste) => i === 0 || etape.niveau !== liste[i - 1]!.niveau);
  return etapes.length > 1 && etapes[0]!.niveau === "vert" ? etapes.slice(1) : etapes;
}

export function chronologieEnMots(
  chronologie: EtapeVigilance[],
  maintenant: Date,
  fuseau: string,
  langue: Langue,
): string {
  const textes = PHENOMENES_TEXTES[langue];
  const phrase = etapesADire(chronologie, maintenant)
    .map((etape) => {
      const couleur = textes.couleurs[etape.niveau];
      const { texte, date } = quand(etape.debut, maintenant, fuseau, langue);
      return Date.parse(etape.debut) <= maintenant.getTime()
        ? textes.depuis(couleur, texte, date)
        : textes.aPartirDe(couleur, texte, date);
    })
    .join(", ");
  return phrase.charAt(0).toUpperCase() + phrase.slice(1);
}
