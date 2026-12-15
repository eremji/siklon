// Gravité d'une île sur une seule échelle, que l'alerte vienne de Météo-France ou du NHC
// (US-28 : île de départ de la carte ; échelle de la refonte G, reprise par l'US-27).
import { distanceKm } from "./distance";
import { type Ile, trouverIle } from "./iles";
import { evaluerMenaces } from "./nhc/menace";
import type { PositionsPrevues } from "./nhc/positions";
import type { CodeAlerte } from "./nhc/watches";
import type { AlerteIle } from "./partage/ile";
import type { Niveau } from "./vigilance/niveaux";

const RANG_MF: Record<Niveau, number> = { violet: 9, rouge: 8, orange: 6, jaune: 3, vert: 0, gris: 0 };
const RANG_NHC: Record<CodeAlerte, number> = { HWR: 7, TWR: 5, HWA: 4, TWA: 2 };

/** Rang de gravité de l'alerte en cours : plus il est haut, plus l'île est menacée. */
export function rangGravite(alerte: AlerteIle): number {
  if (alerte.etat.etat !== "ok") return 0;
  if (alerte.source === "meteo-france") return RANG_MF[alerte.etat.niveau];
  return Math.max(0, ...alerte.etat.alertes.map(({ code }) => RANG_NHC[code]));
}

interface SystemePlace {
  latitude: number;
  longitude: number;
}

/**
 * Île sur laquelle la carte s'ouvre : celle demandée (on vient de sa page, suivie ou non),
 * sinon la plus grave des îles suivies ; à gravité égale, la plus proche d'un système actif, puis la première de la liste.
 */
export function ileDeDepart({
  iles,
  alertes,
  systemes,
  demandee,
}: {
  iles: Ile[];
  /** Alerte de chaque île, dans l'ordre de `iles`. */
  alertes: AlerteIle[];
  systemes: SystemePlace[];
  demandee?: string;
}): Ile | undefined {
  const voulue = demandee ? trouverIle(demandee) : undefined;
  if (voulue) return voulue;
  const procheKm = (ile: Ile) =>
    Math.min(Infinity, ...systemes.map((s) => distanceKm(ile.pointReference, { lat: s.latitude, lon: s.longitude })));
  return iles
    .map((ile, rang) => ({ ile, rang, gravite: alertes[rang] ? rangGravite(alertes[rang]) : 0, km: procheKm(ile) }))
    .sort((a, b) => b.gravite - a.gravite || a.km - b.km || a.rang - b.rang)[0]?.ile;
}

/**
 * US-27 (#200) : îles suivies de la plus menacée à la moins menacée, sur l'échelle Siklon de
 * `rangGravite` (décision 6 de la refonte G, jamais une équivalence officielle). À gravité égale, celle
 * où un système passe au plus près d'abord (estimation Siklon, dans `RADIUS_WATCH_KM`), puis l'ordre reçu.
 */
export function ordreDesIles<E extends { ile: Ile; alerte: AlerteIle }>(
  entrees: E[],
  systemes: { id: string }[],
  positions: Record<string, PositionsPrevues>,
): E[] {
  const plusPresKm = (ile: Ile) =>
    Math.min(Infinity, ...evaluerMenaces(ile, systemes, positions).menaces.map(({ passage }) => passage.distanceKm));
  return entrees
    .map((entree, rang) => ({ entree, rang, gravite: rangGravite(entree.alerte), km: plusPresKm(entree.ile) }))
    .sort((a, b) => b.gravite - a.gravite || a.km - b.km || a.rang - b.rang)
    .map(({ entree }) => entree);
}
