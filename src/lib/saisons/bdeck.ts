// Parseur des fichiers « best track » provisoires du NHC (b-decks ATCF, US-18) : une ligne par
// heure et par rayon de vent, colonnes séparées par des virgules. Le fichier vient de l'extérieur :
// chaque champ lu est validé, et un fichier qui contient une erreur est écarté en entier.
// Le résultat a la forme d'une tempête HURDAT2, pour réutiliser les calculs de passage (US-04).
import type { PointHurdat2, StatutHurdat2, TempeteHurdat2 } from "../hurdat2/parseur";

// Types ATCF → statuts HURDAT2. Les types absents de la table (IN, DS, MD, XX…) sont ignorés.
const STATUTS_ATCF: Record<string, StatutHurdat2> = {
  TD: "TD",
  TS: "TS",
  HU: "HU",
  TY: "HU",
  ST: "HU",
  SD: "SD",
  SS: "SS",
  EX: "EX",
  ET: "EX",
  PT: "EX",
  LO: "LO",
  WV: "WV",
  DB: "DB",
};

/** Statuts d'un système qui n'est pas encore formé : écartés en tête de trajectoire. */
const PERTURBATION = new Set<StatutHurdat2>(["DB", "LO", "WV"]);
/** Statuts d'un cyclone tropical ou subtropical : un b-deck sans aucun n'est pas un système. */
export const STATUTS_CYCLONE = new Set<StatutHurdat2>(["TD", "TS", "HU", "SD", "SS"]);

// Noms provisoires donnés par l'ATCF avant la formation.
const NOMS_PROVISOIRES = /^(GENESIS\d*|INVEST)$/;

class ErreurBdeck extends Error {}

function lireHeure(dtg: string): Date {
  const trouve = /^(\d{4})(\d{2})(\d{2})(\d{2})$/.exec(dtg);
  if (!trouve) throw new ErreurBdeck("date");
  const [a, m, j, h] = trouve.slice(1).map(Number);
  const date = new Date(Date.UTC(a, m - 1, j, h));
  if (date.getUTCMonth() !== m - 1 || date.getUTCDate() !== j || h > 23) throw new ErreurBdeck("date");
  return date;
}

// « 160N » : dixièmes de degré suivis de l'hémisphère.
function lireCoordonnee(valeur: string, positif: "N" | "E", negatif: "S" | "W", max: number): number {
  const trouve = /^(\d{1,4})([NSEW])$/.exec(valeur);
  if (!trouve || (trouve[2] !== positif && trouve[2] !== negatif)) throw new ErreurBdeck("position");
  const degres = Number(trouve[1]) / 10;
  if (degres > max) throw new ErreurBdeck("position");
  return trouve[2] === positif ? degres : -degres;
}

// 0 signifie « absent » dans les b-decks.
function lireEntier(valeur: string, min: number, max: number): number | null {
  if (!/^\d+$/.test(valeur)) throw new ErreurBdeck("nombre");
  const nombre = Number(valeur);
  return nombre >= min && nombre <= max ? nombre : null;
}

/** Système du b-deck, ou null si le fichier est vide, invalide, hors Atlantique ou jamais formé. */
export function parserBdeck(texte: string): TempeteHurdat2 | null {
  const lignes = texte.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lignes.length === 0) return null;
  try {
    let numero: number | null = null;
    let annee: number | null = null;
    let nom = "UNNAMED";
    const parHeure = new Map<number, PointHurdat2>();
    for (const ligne of lignes) {
      const champs = ligne.split(",").map((c) => c.trim());
      if (champs.length < 11 || champs[0] !== "AL" || champs[4] !== "BEST") throw new ErreurBdeck("ligne");
      if (!/^\d{2}$/.test(champs[1])) throw new ErreurBdeck("numéro");
      const horodatage = lireHeure(champs[2]);
      if (numero === null) [numero, annee] = [Number(champs[1]), horodatage.getUTCFullYear()];
      if (Number(champs[1]) !== numero) throw new ErreurBdeck("numéro");
      const statut = STATUTS_ATCF[champs[10]];
      if (!statut || parHeure.has(horodatage.getTime())) continue;
      parHeure.set(horodatage.getTime(), {
        horodatage,
        identifiant: null,
        statut,
        lat: lireCoordonnee(champs[6], "N", "S", 90),
        lon: lireCoordonnee(champs[7], "E", "W", 180),
        ventKt: lireEntier(champs[8], 1, 250),
        pressionMb: lireEntier(champs[9], 850, 1100),
      });
      const nomLu = (champs[27] ?? "").toUpperCase();
      if (/^[A-Z][A-Z0-9-]*$/.test(nomLu) && !NOMS_PROVISOIRES.test(nomLu)) nom = nomLu;
    }
    const points = [...parHeure.values()].sort((a, b) => a.horodatage.getTime() - b.horodatage.getTime());
    if (numero === null || annee === null || !points.some((p) => STATUTS_CYCLONE.has(p.statut))) return null;
    const debut = points.findIndex((p) => !PERTURBATION.has(p.statut));
    return {
      id: `AL${String(numero).padStart(2, "0")}${annee}`,
      bassin: "AL",
      numero,
      annee,
      nom,
      points: points.slice(debut),
    };
  } catch (erreur) {
    if (erreur instanceof ErreurBdeck) return null;
    throw erreur;
  }
}
