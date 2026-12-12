// US-28 (#201) : cercle de surveillance autour de l'île choisie et cadrage de la carte sur lui.
import { RADIUS_WATCH_KM, RAYON_TERRE_KM } from "@/lib/constantes";
import { type Position, distanceKm } from "@/lib/distance";
import type { Ile } from "@/lib/iles";
import type { Position as PointGeoJson, Prevision } from "@/lib/nhc/previsions";
import type { Emprise } from "./emprise";

const SEGMENTS = 64;
const enRadians = (degres: number) => (degres * Math.PI) / 180;
const enDegres = (radians: number) => (radians * 180) / Math.PI;

/** Anneau fermé [longitude, latitude] des points situés à `rayonKm` du centre (grand cercle). */
export function cercleSurveillance(centre: Position, rayonKm: number): PointGeoJson[] {
  const angle = rayonKm / RAYON_TERRE_KM;
  const lat1 = enRadians(centre.lat);
  const lon1 = enRadians(centre.lon);
  const points = Array.from({ length: SEGMENTS }, (_, i): PointGeoJson => {
    const cap = (2 * Math.PI * i) / SEGMENTS;
    const lat2 = Math.asin(Math.sin(lat1) * Math.cos(angle) + Math.cos(lat1) * Math.sin(angle) * Math.cos(cap));
    const lon2 =
      lon1 + Math.atan2(Math.sin(cap) * Math.sin(angle) * Math.cos(lat1), Math.cos(angle) - Math.sin(lat1) * Math.sin(lat2));
    return [enDegres(lon2), enDegres(lat2)];
  });
  return [...points, points[0]!];
}

export interface SystemePlace {
  id: string;
  latitude: number;
  longitude: number;
}

/** Système actif le plus proche du point de référence de l'île, s'il y en a un. */
export function systemeLePlusProche<S extends SystemePlace>(ile: Ile, systemes: S[]): S | undefined {
  const distance = (s: S) => distanceKm(ile.pointReference, { lat: s.latitude, lon: s.longitude });
  return systemes.reduce<S | undefined>((retenu, s) => (!retenu || distance(s) < distance(retenu) ? s : retenu), undefined);
}

/** Cadre de la carte : le cercle de l'île, le système le plus proche et sa trajectoire prévue. */
export function cadrageIle(ile: Ile, systemes: SystemePlace[], previsions: Record<string, Prevision>): Emprise {
  const proche = systemeLePlusProche(ile, systemes);
  const prevision = proche && previsions[proche.id];
  const points: PointGeoJson[] = [
    ...cercleSurveillance(ile.pointReference, RADIUS_WATCH_KM),
    ...(proche ? [[proche.longitude, proche.latitude] as PointGeoJson] : []),
    ...(prevision ? [...prevision.trajectoire.flat(), ...prevision.cone.flat(2)] : []),
  ];
  const [premier] = points;
  return points.reduce<Emprise>(
    ([[ouest, sud], [est, nord]], [lon, lat]) => [
      [Math.min(ouest, lon), Math.min(sud, lat)],
      [Math.max(est, lon), Math.max(nord, lat)],
    ],
    [premier!, premier!],
  );
}
