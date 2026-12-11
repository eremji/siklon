// Géométrie de la carte simplifiée en SVG, affichée en secours de la carte interactive (US-14).
import type { Emprise } from "./emprise";

/** Cadre du dessin, en unités SVG : 4:3, à peu près la taille de la carte interactive sur un téléphone. */
export const LARGEUR_SVG = 400;
export const HAUTEUR_SVG = 300;
/** Marges intérieures, comme celles de la carte interactive : place pour les pastilles et, à droite, les noms. */
export const MARGES_SVG = { haut: 32, droite: 96, bas: 32, gauche: 32 } as const;
/** Hauteur d'un nom d'île et écart entre le point et son nom, en unités SVG. */
export const HAUTEUR_ETIQUETTE = 14;
const ECART = 6;

export interface Cadre {
  largeur: number;
  hauteur: number;
}

// Projection équirectangulaire, peu déformante à ces latitudes. Comme fitBounds de MapLibre,
// l'emprise est centrée et agrandie au plus dans le cadre, marges déduites, sans être étirée.
function parametres([[ouest, sud], [est, nord]]: Emprise) {
  const cosinus = Math.cos((((sud + nord) / 2) * Math.PI) / 180);
  const largeurUtile = LARGEUR_SVG - MARGES_SVG.gauche - MARGES_SVG.droite;
  const hauteurUtile = HAUTEUR_SVG - MARGES_SVG.haut - MARGES_SVG.bas;
  return {
    cosinus,
    // Unités SVG par degré de latitude.
    echelle: Math.min(largeurUtile / ((est - ouest) * cosinus), hauteurUtile / (nord - sud)),
    centreX: MARGES_SVG.gauche + largeurUtile / 2,
    centreY: MARGES_SVG.haut + hauteurUtile / 2,
    longitudeCentre: (ouest + est) / 2,
    latitudeCentre: (sud + nord) / 2,
  };
}

export function cadreSvg(emprise: Emprise): Cadre & {
  projeter: (longitude: number, latitude: number) => { x: number; y: number };
} {
  const { cosinus, echelle, centreX, centreY, longitudeCentre, latitudeCentre } = parametres(emprise);
  return {
    largeur: LARGEUR_SVG,
    hauteur: HAUTEUR_SVG,
    projeter: (longitude, latitude) => ({
      x: centreX + (longitude - longitudeCentre) * cosinus * echelle,
      y: centreY - (latitude - latitudeCentre) * echelle,
    }),
  };
}

/** Zone réellement visible du dessin, en degrés : l'emprise plus les marges et le complément au 4:3. */
export function cadreVisible(emprise: Emprise): { lonMin: number; lonMax: number; latMin: number; latMax: number } {
  const { cosinus, echelle, centreX, centreY, longitudeCentre, latitudeCentre } = parametres(emprise);
  const longitude = (x: number) => longitudeCentre + (x - centreX) / (cosinus * echelle);
  const latitude = (y: number) => latitudeCentre - (y - centreY) / echelle;
  return { lonMin: longitude(0), lonMax: longitude(LARGEUR_SVG), latMin: latitude(HAUTEUR_SVG), latMax: latitude(0) };
}

export interface Etiquette {
  id: string;
  /** Position du point nommé. */
  x: number;
  y: number;
  /** Largeur estimée du nom. */
  largeur: number;
  /** Écart entre le point et son nom, plus grand quand un anneau entoure le point (US-28). */
  ecart?: number;
}

export interface Zone {
  x: number;
  y: number;
  largeur: number;
  hauteur: number;
}

export type Cote = "droite" | "gauche" | "dessus" | "dessous";

export interface EtiquettePlacee {
  id: string;
  cote: Cote;
  /** Point d'ancrage du texte : début à droite, fin à gauche, milieu dessus et dessous. */
  x: number;
  y: number;
}

const COTES: Cote[] = ["droite", "gauche", "dessus", "dessous"];

function zone({ x, y, largeur, ecart = ECART }: Etiquette, cote: Cote): Zone {
  const h = HAUTEUR_ETIQUETTE;
  switch (cote) {
    case "droite":
      return { x: x + ecart, y: y - h / 2, largeur, hauteur: h };
    case "gauche":
      return { x: x - ecart - largeur, y: y - h / 2, largeur, hauteur: h };
    case "dessus":
      return { x: x - largeur / 2, y: y - ecart - h, largeur, hauteur: h };
    case "dessous":
      return { x: x - largeur / 2, y: y + ecart, largeur, hauteur: h };
  }
}

function ancre({ x, y, ecart = ECART }: Etiquette, cote: Cote): { x: number; y: number } {
  const h = HAUTEUR_ETIQUETTE;
  switch (cote) {
    case "droite":
      return { x: x + ecart, y };
    case "gauche":
      return { x: x - ecart, y };
    case "dessus":
      return { x, y: y - ecart - h / 2 };
    case "dessous":
      return { x, y: y + ecart + h / 2 };
  }
}

const seChevauchent = (a: Zone, b: Zone) =>
  a.x < b.x + b.largeur && b.x < a.x + a.largeur && a.y < b.y + b.hauteur && b.y < a.y + a.hauteur;

const dansLeCadre = (z: Zone, { largeur, hauteur }: Cadre) =>
  z.x >= 0 && z.y >= 0 && z.x + z.largeur <= largeur && z.y + z.hauteur <= hauteur;

// Placement glouton, dans l'ordre reçu : chaque nom prend le premier côté libre, ou n'est pas affiché.
export function placerEtiquettes(etiquettes: Etiquette[], occupees: Zone[], cadre: Cadre): EtiquettePlacee[] {
  const prises = [...occupees];
  const placees: EtiquettePlacee[] = [];
  for (const etiquette of etiquettes) {
    const cote = COTES.find((c) => {
      const z = zone(etiquette, c);
      return dansLeCadre(z, cadre) && !prises.some((p) => seChevauchent(z, p));
    });
    if (!cote) continue;
    prises.push(zone(etiquette, cote));
    placees.push({ id: etiquette.id, cote, ...ancre(etiquette, cote) });
  }
  return placees;
}
