// Lecture des « Données climatologiques de base – horaires » de Météo-France (US-19) : CSV séparé
// par des « ; », une ligne par poste et par heure, un code qualité par valeur (colonnes Q…).
//
// Les heures du fichier sont à l'heure locale des Antilles (UTC−4 toute l'année), y compris pour les
// années anciennes : vérifié contre l'archive SYNOP, datée en UTC. La ligne HH couvre l'heure qui précède.

const HEURE_MS = 3_600_000;
const JOUR_MS = 24 * HEURE_MS;
const DECALAGE_LOCAL_MS = 4 * HEURE_MS;
const DOUTEUSE = "2";

export interface Observation {
  /** m/s pour le vent et la rafale, hPa pour la pression. */
  valeur: number;
  horodatage: Date;
  /** false : mesurée à un moment inconnu de l'heure qui précède `horodatage`. */
  heureExacte: boolean;
}

export interface ReleveHoraire {
  poste: string;
  horodatage: Date;
  /** Vent instantané maximal de l'heure. */
  rafale: Observation | null;
  /** Vent moyen sur 10 minutes : le plus fort de l'heure. */
  vent: Observation | null;
  /** Pression au niveau de la mer : la plus basse de l'heure. */
  pression: Observation | null;
}

const VALEURS = ["FF", "FXY", "FXI", "PMER", "PMERMIN"] as const;
const COLONNES = ["NUM_POSTE", "AAAAMMJJHH", "HXY", "HXI", ...VALEURS, ...VALEURS.map((v) => `Q${v}`)];

function lireHeureLocale(texte: string): Date {
  const trouve = /^(\d{4})(\d{2})(\d{2})(\d{2})$/.exec(texte);
  const [annee, mois, jour, heure] = (trouve ?? []).slice(1).map(Number);
  const local = new Date(Date.UTC(annee, mois - 1, jour, heure));
  if (!trouve || heure > 23 || local.getUTCMonth() !== mois - 1 || local.getUTCDate() !== jour) {
    throw new Error(`date illisible : « ${texte} »`);
  }
  return new Date(local.getTime() + DECALAGE_LOCAL_MS);
}

/** Instant noté hhmm (sans zéros de tête) dans l'heure qui précède `fin`, ou null s'il n'y tombe pas. */
function instantDansLHeure(hhmm: string, fin: Date): Date | null {
  if (!/^\d{1,4}$/.test(hhmm)) return null;
  const [heures, minutes] = [Math.floor(Number(hhmm) / 100), Number(hhmm) % 100];
  if (minutes > 59) return null;
  const finLocale = fin.getTime() - DECALAGE_LOCAL_MS;
  const minuit = Math.floor(finLocale / JOUR_MS) * JOUR_MS;
  let instant = minuit + heures * HEURE_MS + minutes * 60_000;
  if (instant > finLocale) instant -= JOUR_MS; // La ligne de 0 h couvre la fin de la veille.
  return finLocale - instant <= HEURE_MS ? new Date(instant + DECALAGE_LOCAL_MS) : null;
}

/**
 * Prépare la lecture d'un fichier à partir de son en-tête. La fonction rendue lit une ligne :
 * null pour un poste non retenu, une erreur pour une ligne illisible.
 */
export function lecteurHoraire(
  entete: string,
  postes: ReadonlySet<string>,
): (ligne: string) => ReleveHoraire | null {
  const noms = entete.trim().split(";");
  const manquantes = COLONNES.filter((c) => !noms.includes(c));
  if (manquantes.length > 0) throw new Error(`colonnes manquantes : ${manquantes.join(", ")}`);
  const position = new Map(noms.map((nom, i) => [nom, i]));

  return (ligne) => {
    const champs = ligne.trimEnd().split(";");
    const champ = (nom: string) => champs[position.get(nom)!] ?? "";
    const poste = champ("NUM_POSTE");
    if (!postes.has(poste)) return null;
    const horodatage = lireHeureLocale(champ("AAAAMMJJHH"));

    const lire = (nom: (typeof VALEURS)[number]): number | null => {
      const texte = champ(nom);
      if (texte === "" || champ(`Q${nom}`) === DOUTEUSE) return null;
      const valeur = Number(texte);
      if (!Number.isFinite(valeur)) throw new Error(`${nom} illisible : « ${texte} »`);
      return valeur;
    };
    const aLHeureRonde = (valeur: number | null): Observation | null =>
      valeur === null ? null : { valeur, horodatage, heureExacte: true };
    const dansLHeure = (valeur: number | null, hhmm: string): Observation | null => {
      if (valeur === null) return null;
      const instant = instantDansLHeure(hhmm, horodatage);
      return { valeur, horodatage: instant ?? horodatage, heureExacte: instant !== null };
    };

    const ff = aLHeureRonde(lire("FF"));
    const fxy = dansLHeure(lire("FXY"), champ("HXY"));
    const pmer = aLHeureRonde(lire("PMER"));
    const pmerMin = dansLHeure(lire("PMERMIN"), "");
    return {
      poste,
      horodatage,
      rafale: dansLHeure(lire("FXI"), champ("HXI")),
      // À égalité, la valeur à l'heure ronde est gardée : son heure est sûre.
      vent: ff && fxy ? (fxy.valeur > ff.valeur ? fxy : ff) : (ff ?? fxy),
      pression: pmer && pmerMin ? (pmerMin.valeur < pmer.valeur ? pmerMin : pmer) : (pmer ?? pmerMin),
    };
  };
}
