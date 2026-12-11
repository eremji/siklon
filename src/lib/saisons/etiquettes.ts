// Placement des noms sur la carte de la saison (US-18, règle validée le 2026-12-11) : chaque nom
// s'écrit près du point d'intensité maximale de sa trajectoire, en haut à droite d'abord, puis aux
// trois autres coins du point. S'il ne tient nulle part sans sortir du dessin ni en chevaucher un
// autre, il est omis : la liste sous la carte et la description du dessin le donnent toujours.

/** Écart entre le point et le nom, en unités du dessin. */
const ECART = 8;

export interface DemandeEtiquette {
  id: string;
  /** Point d'ancrage dans le dessin. */
  x: number;
  y: number;
  /** Taille estimée du texte. */
  largeur: number;
  hauteur: number;
}

/** Position d'un élément SVG `<text>` : x selon l'ancre, y sur la ligne de base. */
export interface EtiquettePlacee {
  x: number;
  y: number;
  ancre: "start" | "end";
}

interface Boite {
  gauche: number;
  haut: number;
  droite: number;
  bas: number;
}

const COINS = [
  { aDroite: true, enHaut: true },
  { aDroite: false, enHaut: true },
  { aDroite: true, enHaut: false },
  { aDroite: false, enHaut: false },
] as const;

const chevauche = (a: Boite, b: Boite) => a.gauche < b.droite && b.gauche < a.droite && a.haut < b.bas && b.haut < a.bas;

/** Place les noms dans l'ordre reçu, le premier en priorité ; les noms omis sont absents du résultat. */
export function placerEtiquettes(
  demandes: readonly DemandeEtiquette[],
  dessin: { largeur: number; hauteur: number },
): Map<string, EtiquettePlacee> {
  const placees = new Map<string, EtiquettePlacee>();
  const occupees: Boite[] = [];
  for (const d of demandes) {
    for (const { aDroite, enHaut } of COINS) {
      const gauche = aDroite ? d.x + ECART : d.x - ECART - d.largeur;
      const haut = enHaut ? d.y - ECART - d.hauteur : d.y + ECART;
      const boite = { gauche, haut, droite: gauche + d.largeur, bas: haut + d.hauteur };
      const dedans = boite.gauche >= 0 && boite.haut >= 0 && boite.droite <= dessin.largeur && boite.bas <= dessin.hauteur;
      if (!dedans || occupees.some((o) => chevauche(o, boite))) continue;
      occupees.push(boite);
      placees.set(d.id, { x: aDroite ? d.x + ECART : d.x - ECART, y: boite.bas, ancre: aDroite ? "start" : "end" });
      break;
    }
  }
  return placees;
}
