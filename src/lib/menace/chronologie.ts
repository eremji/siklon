// Chronologie du passage d'un système près d'une île (US-25) : entrée sous RADIUS_WATCH_KM, plus
// proche passage et sortie, estimés sur la trajectoire prévue du NHC. Estimation Siklon, pas officielle.
import { RADIUS_WATCH_KM } from "../constantes";
import { type Position, distanceKm } from "../distance";
import type { PositionPrevue } from "../nhc/positions";

/** Où se trouve le système, vu de l'île, en 8 secteurs. */
export type Direction = "nord" | "nord-est" | "est" | "sud-est" | "sud" | "sud-ouest" | "ouest" | "nord-ouest";

const DIRECTIONS: readonly Direction[] = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ouest", "ouest", "nord-ouest"];

export interface Chronologie {
  /** Première heure (ISO, UTC) où le système est dans le rayon ; null s'il n'y passe jamais. */
  entree: string | null;
  plusPres: { heure: string; distanceKm: number; direction: Direction };
  /** Heure où il en ressort ; null s'il n'y passe jamais ou y est encore à la fin de la prévision. */
  sortie: string | null;
}

export type Etape =
  | { type: "approche"; heure: string }
  | { type: "maintenant"; distanceKm: number }
  | { type: "plusPres"; heure: string; distanceKm: number; direction: Direction }
  | { type: "eloignement"; heure: string }
  | { type: "eloigne" };

// Même pas que le plus proche passage de l'US-03 : la trajectoire est interpolée entre deux positions.
const PAS_MS = 15 * 60_000;
const enRadians = (degres: number) => (degres * Math.PI) / 180;

/** Positions interpolées tous les quarts d'heure, de la première à la dernière position prévue. */
function parcours(positions: PositionPrevue[]): { t: number; position: Position }[] {
  if (positions.length === 0) return [];
  const points = [{ t: Date.parse(positions[0].valideLe), position: positions[0] as Position }];
  for (let i = 1; i < positions.length; i += 1) {
    const [debut, fin] = [positions[i - 1], positions[i]];
    const [t0, t1] = [Date.parse(debut.valideLe), Date.parse(fin.valideLe)];
    const pas = Math.max(1, Math.round((t1 - t0) / PAS_MS));
    for (let k = 1; k <= pas; k += 1) {
      const f = k / pas;
      points.push({
        t: t0 + (t1 - t0) * f,
        position: { lat: debut.lat + (fin.lat - debut.lat) * f, lon: debut.lon + (fin.lon - debut.lon) * f },
      });
    }
  }
  return points;
}

/** Direction du système vu du point (cap initial de l'orthodromie), arrondie au secteur le plus proche. */
function direction(depuis: Position, vers: Position): Direction {
  const [p1, p2] = [enRadians(depuis.lat), enRadians(vers.lat)];
  const dLon = enRadians(vers.lon - depuis.lon);
  const cap = Math.atan2(Math.sin(dLon) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dLon));
  const degres = ((cap * 180) / Math.PI + 360) % 360;
  return DIRECTIONS[Math.round(degres / 45) % 8]!;
}

export function chronologiePassage(
  positions: PositionPrevue[],
  point: Position,
  rayonKm: number = RADIUS_WATCH_KM,
): Chronologie | null {
  const points = parcours(positions).map(({ t, position }) => ({ t, position, distance: distanceKm(position, point) }));
  if (points.length === 0) return null;
  const proche = points.reduce((meilleur, p) => (p.distance < meilleur.distance ? p : meilleur));
  const dedans = points.filter(({ distance }) => distance <= rayonKm);
  const derniere = dedans.at(-1);
  const sortie = derniere && derniere !== points.at(-1) ? points[points.indexOf(derniere) + 1]! : null;
  return {
    entree: dedans[0] ? new Date(dedans[0].t).toISOString() : null,
    plusPres: {
      heure: new Date(proche.t).toISOString(),
      distanceKm: proche.distance,
      direction: direction(point, proche.position),
    },
    sortie: sortie ? new Date(sortie.t).toISOString() : null,
  };
}

/** Distance estimée du système au point à une heure donnée (bornée à la période de la prévision). */
function distanceA(positions: PositionPrevue[], point: Position, maintenant: Date): number {
  const points = parcours(positions);
  const t = maintenant.getTime();
  const proche = points.reduce((meilleur, p) => (Math.abs(p.t - t) < Math.abs(meilleur.t - t) ? p : meilleur));
  return distanceKm(proche.position, point);
}

/** Étapes encore à venir à l'heure donnée ; l'étape en cours (« Maintenant ») vient en premier. */
export function etapesPassage(
  { entree, plusPres, sortie }: Chronologie,
  positions: PositionPrevue[],
  point: Position,
  maintenant: Date,
): Etape[] {
  if (entree === null) return [{ type: "plusPres", ...plusPres }];
  const t = maintenant.getTime();
  if (sortie !== null && t >= Date.parse(sortie)) return [{ type: "eloigne" }];
  const etapes: Etape[] =
    t < Date.parse(entree)
      ? [{ type: "approche", heure: entree }]
      : [{ type: "maintenant", distanceKm: distanceA(positions, point, maintenant) }];
  if (t < Date.parse(plusPres.heure)) etapes.push({ type: "plusPres", ...plusPres });
  if (sortie !== null) etapes.push({ type: "eloignement", heure: sortie });
  return etapes;
}
