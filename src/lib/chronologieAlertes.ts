// Chronologie des alertes d'un système, île par île (US-09), à partir des périodes enregistrées.
// Îles sans vigilance Météo-France : seule l'alerte NHC la plus grave en cours est montrée à chaque
// instant (décision du 2026-12-04), toutes restent enregistrées.
import type { PeriodeAlerte } from "./db/historiqueAlertes";
import { ILES, type Ile } from "./iles";
import type { Langue } from "./langues";
import { CODES_ALERTE, type CodeAlerte } from "./nhc/watches";

export interface PeriodeChronologie {
  source: PeriodeAlerte["source"];
  /** Niveau de vigilance Météo-France ou code NHC. */
  niveau: string;
  debut: string;
  /** null tant que la période est en cours. */
  fin: string | null;
  /** Durée, jusqu'à maintenant pour une période en cours. */
  dureeMs: number;
}

export interface ChronologieIle {
  ile: Ile;
  periodes: PeriodeChronologie[];
}

const instant = (iso: string) => Date.parse(iso);
const gravite = (code: string) => CODES_ALERTE.indexOf(code as CodeAlerte);

function avecDuree(
  { source, niveau, debut, fin }: Omit<PeriodeChronologie, "dureeMs">,
  maintenant: Date,
): PeriodeChronologie {
  const dureeMs = Math.max(0, (fin === null ? maintenant.getTime() : instant(fin)) - instant(debut));
  return { source, niveau, debut, fin, dureeMs };
}

// Découpe le temps aux débuts et fins des alertes ; chaque tranche prend l'alerte la plus grave qui la
// couvre entièrement, puis les tranches voisines de même code sont fusionnées.
function plusGravesNhc(periodes: PeriodeAlerte[]): Omit<PeriodeChronologie, "dureeMs">[] {
  const bornes = [...new Set(periodes.flatMap(({ debut, fin }) => (fin ? [debut, fin] : [debut])))].sort(
    (a, b) => instant(a) - instant(b),
  );
  const tranches = bornes.map((debut, i) => ({ debut, fin: bornes[i + 1] ?? null }));
  const resultat: Omit<PeriodeChronologie, "dureeMs">[] = [];
  for (const tranche of tranches) {
    const couvrantes = periodes.filter(
      (p) =>
        instant(p.debut) <= instant(tranche.debut) &&
        (p.fin === null || (tranche.fin !== null && instant(p.fin) >= instant(tranche.fin))),
    );
    const [plusGrave] = couvrantes.sort((a, b) => gravite(a.niveau) - gravite(b.niveau));
    if (!plusGrave) continue;
    const precedente = resultat.at(-1);
    if (precedente && precedente.niveau === plusGrave.niveau && precedente.fin === tranche.debut) {
      precedente.fin = tranche.fin;
    } else {
      resultat.push({ source: "nhc", niveau: plusGrave.niveau, debut: tranche.debut, fin: tranche.fin });
    }
  }
  // Une alerte close à son début n'a pas de tranche : montrée seule, si rien ne la recouvre.
  for (const p of periodes) {
    if (p.fin === null || instant(p.fin) !== instant(p.debut)) continue;
    const t = instant(p.debut);
    const recouverte = resultat.some((r) => instant(r.debut) <= t && (r.fin === null || t < instant(r.fin)));
    if (!recouverte) resultat.push({ source: "nhc", niveau: p.niveau, debut: p.debut, fin: p.fin });
  }
  return resultat.sort((a, b) => instant(a.debut) - instant(b.debut));
}

/** Chronologie des périodes d'un système, île par île dans l'ordre du référentiel. */
export function chronologieParIle(periodes: PeriodeAlerte[], maintenant: Date): ChronologieIle[] {
  return ILES.flatMap((ile) => {
    const delIle = periodes.filter((p) => p.ile === ile.slug);
    if (delIle.length === 0) return [];
    const meteoFrance = delIle.filter((p) => p.source === "meteo-france");
    const nhc = plusGravesNhc(delIle.filter((p) => p.source === "nhc"));
    const toutes = [...meteoFrance, ...nhc].sort((a, b) => instant(a.debut) - instant(b.debut));
    return [{ ile, periodes: toutes.map((p) => avecDuree(p, maintenant)) }];
  });
}

const UNITES: Record<Langue, { rien: string; jours: (n: number) => string; heures: string; minutes: string }> = {
  fr: { rien: "moins d'une minute", jours: (n) => (n === 1 ? "1 jour" : `${n} jours`), heures: "h", minutes: "min" },
  en: { rien: "less than a minute", jours: (n) => (n === 1 ? "1 day" : `${n} days`), heures: "hr", minutes: "min" },
};

/** Durée lisible : minutes sous une heure, heures et minutes sous un jour, jours et heures au-delà. */
export function formaterDuree(ms: number, langue: Langue): string {
  const unites = UNITES[langue];
  const minutesTotales = Math.floor(ms / 60_000);
  if (minutesTotales < 1) return unites.rien;
  const jours = Math.floor(minutesTotales / 1440);
  const heures = Math.floor((minutesTotales % 1440) / 60);
  const minutes = minutesTotales % 60;
  const parties =
    jours > 0
      ? [unites.jours(jours), heures > 0 ? `${heures} ${unites.heures}` : ""]
      : [heures > 0 ? `${heures} ${unites.heures}` : "", minutes > 0 ? `${minutes} ${unites.minutes}` : ""];
  return parties.filter(Boolean).join(" ");
}
