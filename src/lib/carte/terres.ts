// Terres de la carte de secours (US-23), calculées sur le serveur : le fichier des côtes
// (196 ko) n'est jamais envoyé au navigateur, seuls les tracés visibles partent dans la page.
import "server-only";
import { type Anneau, cotesDansCadre } from "@/lib/historique/cotes";
import type { Prevision } from "@/lib/nhc/previsions";
import type { Ile } from "@/lib/iles";
import { type Emprise, emprise, pointsAMontrer } from "./emprise";
import { cadreSvg, cadreVisible } from "./simplifiee";
import { type SystemePlace, cadrageIle } from "./surveillance";

// Écart minimal entre deux points gardés, en unités SVG (environ un pixel et demi sur un téléphone).
const ECART_MIN = 1.5;

type Point = [number, number];

// Chemin SVG compact : premier point absolu, puis déplacements relatifs, en unités entières.
function tracer(points: { x: number; y: number }[]): string {
  const gardes: Point[] = [];
  for (const { x, y } of points) {
    const point: Point = [Math.round(x), Math.round(y)];
    const dernier = gardes.at(-1);
    if (!dernier || Math.hypot(point[0] - dernier[0], point[1] - dernier[1]) >= ECART_MIN) gardes.push(point);
  }
  if (gardes.length < 3) return "";
  const [[x0, y0], ...suite] = gardes;
  const deplacements = suite.map(([x, y], i) => `${x - gardes[i][0]} ${y - gardes[i][1]}`);
  return `M${x0} ${y0}l${deplacements.join(" ")}z`;
}

/**
 * Terres visibles sur `CarteSimplifiee` pour les mêmes systèmes et prévisions, en un chemin SVG
 * projeté comme le reste du dessin (`cadreSvg`), découpé à la zone visible (`cadreVisible`).
 */
export function terresCarteSimplifiee(
  systemes: { latitude: number; longitude: number }[],
  previsions: Prevision[],
  anneaux?: readonly Anneau[],
): string {
  return terresDansCadre(emprise(pointsAMontrer(systemes, previsions)), anneaux);
}

/** US-28 : mêmes terres, pour la carte de secours centrée sur chacune des îles, par identifiant d'île. */
export function terresAutourDesIles(
  iles: readonly Ile[],
  systemes: SystemePlace[],
  previsions: Record<string, Prevision>,
): Record<string, string> {
  return Object.fromEntries(iles.map((ile) => [ile.slug, terresDansCadre(cadrageIle(ile, systemes, previsions))]));
}

function terresDansCadre(empriseCarte: Emprise, anneaux?: readonly Anneau[]): string {
  const { projeter } = cadreSvg(empriseCarte);
  return cotesDansCadre(cadreVisible(empriseCarte), anneaux)
    .map((anneau) => tracer(anneau.map(([longitude, latitude]) => projeter(longitude, latitude))))
    .join("");
}
