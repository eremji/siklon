// Heure locale d'une île suivie de son fuseau (US-35) : un e-mail se lit de partout, « 05 h 21 » seul se
// lit comme l'heure du lecteur. « 16 h 42, heure de la Guadeloupe », « 4:42 pm Guadeloupe time ».
import { formaterJourHeure, partiesDate } from "./dates";
import { type Ile, nomAvecArticle, nomIle } from "./iles";
import type { Langue } from "./langues";

/** Ajoute le fuseau à une heure déjà écrite à l'heure de l'île. */
export function avecFuseau(heure: string, ile: Ile, langue: Langue): string {
  if (langue === "en") return `${heure} ${nomIle(ile, langue)} time`;
  const nom = nomAvecArticle(ile, langue);
  return `${heure}, heure ${/^[AEÉHIOU]/.test(nom) ? "d'" : "de "}${nom}`;
}

/** Heure de l'île avec son fuseau, précédée de la date quand ce n'est pas aujourd'hui sur l'île. */
export function heureIle(iso: string, ile: Ile, langue: Langue, maintenant: Date): string {
  const date = new Date(iso);
  const lue = partiesDate(date, ile.fuseau, langue);
  const jour = partiesDate(maintenant, ile.fuseau, langue);
  if (lue.day !== jour.day || lue.month !== jour.month) {
    return avecFuseau(formaterJourHeure(date, ile.fuseau, langue), ile, langue);
  }
  const heure = langue === "fr" ? `${lue.hour} h ${lue.minute}` : `${lue.hour}:${lue.minute} ${lue.dayPeriod}`;
  return avecFuseau(heure, ile, langue);
}
