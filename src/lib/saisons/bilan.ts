// Bilan d'une saison de l'Atlantique (US-18) : tempêtes nommées, ouragans et ouragans majeurs, et
// liste des systèmes nommés. Les tempêtes viennent de HURDAT2 ou des b-decks provisoires, sous la même forme.
// Comme les moyennes de la NOAA, seuls comptent les cyclones tropicaux et subtropicaux : une
// dépression jamais nommée n'est ni comptée ni listée, et une phase extratropicale ne fixe pas l'intensité.
import type { TempeteHurdat2 } from "../hurdat2/parseur";
import { type Categorie, calculerPassage, categorieVent } from "../hurdat2/passages";
import type { Position } from "../distance";
import { ILES, type Ile } from "../iles";
import { STATUTS_CYCLONE } from "./bdeck";

/** Seuil d'un ouragan majeur : catégorie 3 de Saffir-Simpson. */
const CATEGORIE_MAJEURE = 3;

export interface SystemeBilan {
  id: string;
  nom: string;
  /** Premier et dernier point de la trajectoire (UTC). */
  debut: Date;
  fin: Date;
  /** Vent maximal soutenu des phases tropicales ou subtropicales. */
  ventMaxKt: number | null;
  categorie: Categorie | null;
  /** Îles du référentiel approchées à moins de RADIUS_IMPACT_KM, dans l'ordre du référentiel. */
  iles: string[];
  /** Toute la trajectoire, pour la carte de la saison. */
  trace: Position[];
  /** Premier point où le vent tropical ou subtropical atteint son maximum : là s'écrit le nom sur la carte. */
  pointMax: Position;
}

export interface Bilan {
  annee: number;
  tempetesNommees: number;
  ouragans: number;
  ouragansMajeurs: number;
  /** Systèmes nommés, dans l'ordre de formation. */
  systemes: SystemeBilan[];
}

type Tempete = Pick<TempeteHurdat2, "id" | "nom" | "points">;

function systeme(tempete: Tempete, iles: readonly Ile[]): SystemeBilan | null {
  const phases = tempete.points.filter((p) => STATUTS_CYCLONE.has(p.statut));
  if (!phases.some((p) => p.statut === "TS" || p.statut === "SS" || p.statut === "HU")) return null;
  const vents = phases.flatMap((p) => (p.ventKt === null ? [] : [p.ventKt]));
  const ventMaxKt = vents.length > 0 ? Math.max(...vents) : null;
  const plusFort = phases.find((p) => p.ventKt === ventMaxKt) ?? phases[0];
  // Un ouragan l'est par son statut, et sa catégorie suit le vent de ses phases d'ouragan ;
  // sinon, le système nommé reste une tempête (catégorie 0).
  const ventsOuragan = phases.flatMap((p) => (p.statut === "HU" && p.ventKt !== null ? [p.ventKt] : []));
  const categorie: Categorie | null =
    ventsOuragan.length > 0 ? categorieVent(Math.max(...ventsOuragan)) : ventMaxKt === null ? null : 0;
  return {
    id: tempete.id,
    nom: tempete.nom,
    debut: tempete.points[0].horodatage,
    fin: tempete.points[tempete.points.length - 1].horodatage,
    ventMaxKt,
    categorie,
    iles: iles.filter((ile) => calculerPassage(tempete, ile) !== null).map((ile) => ile.slug),
    trace: tempete.points.map(({ lat, lon }) => ({ lat, lon })),
    pointMax: { lat: plusFort.lat, lon: plusFort.lon },
  };
}

export function calculerBilan(annee: number, tempetes: readonly Tempete[], iles: readonly Ile[] = ILES): Bilan {
  const systemes = tempetes
    .flatMap((t) => {
      const s = systeme(t, iles);
      return s ? [s] : [];
    })
    .sort((a, b) => a.debut.getTime() - b.debut.getTime());
  const ouragans = systemes.filter((s) => s.categorie !== null && s.categorie >= 1);
  return {
    annee,
    tempetesNommees: systemes.length,
    ouragans: ouragans.length,
    ouragansMajeurs: ouragans.filter((s) => s.categorie! >= CATEGORIE_MAJEURE).length,
    systemes,
  };
}
