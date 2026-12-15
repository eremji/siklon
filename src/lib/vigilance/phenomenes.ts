// Phénomènes en vigilance d'une île (US-30) : `phenomenon_items` du domaine de l'île entière dans le
// bulletin CDPV85. Un phénomène illisible est écarté seul : le niveau de l'île reste affiché.
import { PHENOMENES_VIGILANCE } from "@/lib/constantes";
import { raisonEchec } from "@/lib/nhc/journal";
import { lireHeureUtc } from "./heureUtc";
import { type Niveau, estNiveau, niveauDepuisCode } from "./niveaux";

export type Phenomene = (typeof PHENOMENES_VIGILANCE)[keyof typeof PHENOMENES_VIGILANCE];

/** Étape de la chronologie d'un phénomène : son niveau à partir de `debut` (ISO 8601 UTC). */
export interface EtapeVigilance {
  niveau: Niveau;
  debut: string;
}

/** Un phénomène lu, quel que soit son niveau. L'US-31 y ajoutera les valeurs chiffrées du bulletin. */
export interface PhenomeneVigilance {
  phenomene: Phenomene;
  niveau: Niveau;
  /** Étapes triées par heure de début. */
  chronologie: EtapeVigilance[];
}

function estObjet(valeur: unknown): valeur is Record<string, unknown> {
  return typeof valeur === "object" && valeur !== null && !Array.isArray(valeur);
}

/**
 * Niveau d'un code de couleur par phénomène : 1 à 6 comme le niveau de l'île ; 0 et -1 (sans objet,
 * pas de prévision) valent « pas de vigilance », donc vert. Tout autre code est inconnu (décision du 2026-12-15).
 */
function niveauPhenomene(code: unknown, champ: string): Niveau {
  if (Number.isInteger(code) && (code as number) <= 0) return "vert";
  const niveau = niveauDepuisCode(code);
  if (!niveau) throw new Error(`${champ} inconnu`);
  return niveau;
}

function lirePhenomene(item: unknown): PhenomeneVigilance {
  if (!estObjet(item)) throw new Error("phénomène invalide");
  const phenomene = PHENOMENES_VIGILANCE[item.phenomenon_id as keyof typeof PHENOMENES_VIGILANCE];
  if (!phenomene || !Number.isInteger(item.phenomenon_id)) throw new Error("phenomenon_id inconnu");
  const niveau = niveauPhenomene(item.phenomenon_max_color_id, "phenomenon_max_color_id");
  const etapes = item.timelaps_items;
  if (!Array.isArray(etapes) || etapes.length === 0) throw new Error("timelaps_items vide");
  const chronologie = etapes.map((etape: unknown) => {
    if (!estObjet(etape)) throw new Error("étape invalide");
    return { niveau: niveauPhenomene(etape.color_id, "color_id"), debut: lireHeureUtc(etape.begin_time, "begin_time") };
  });
  chronologie.sort((a, b) => Date.parse(a.debut) - Date.parse(b.debut));
  return { phenomene, niveau, chronologie };
}

export function lirePhenomenes(items: unknown): PhenomeneVigilance[] {
  if (!Array.isArray(items)) {
    console.warn("[vigilance] phenomenon_items illisible");
    return [];
  }
  const phenomenes: PhenomeneVigilance[] = [];
  for (const item of items) {
    try {
      const lu = lirePhenomene(item);
      if (phenomenes.some((p) => p.phenomene === lu.phenomene)) throw new Error(`${lu.phenomene} en double`);
      phenomenes.push(lu);
    } catch (erreur) {
      console.warn("[vigilance] phénomène écarté", { raison: raisonEchec(erreur) });
    }
  }
  return phenomenes;
}

const NOMS = Object.values(PHENOMENES_VIGILANCE) as readonly string[];

const estHeure = (valeur: unknown): valeur is string => typeof valeur === "string" && !Number.isNaN(Date.parse(valeur));

function estPhenomeneGarde(valeur: unknown): valeur is PhenomeneVigilance {
  return (
    estObjet(valeur) &&
    typeof valeur.phenomene === "string" &&
    NOMS.includes(valeur.phenomene) &&
    estNiveau(valeur.niveau) &&
    Array.isArray(valeur.chronologie) &&
    valeur.chronologie.length > 0 &&
    valeur.chronologie.every((etape: unknown) => estObjet(etape) && estNiveau(etape.niveau) && estHeure(etape.debut))
  );
}

/**
 * Phénomènes de la dernière lecture gardée en base (US-11), revalidés. Une lecture d'avant l'US-30 n'en a
 * pas, et un contenu inattendu n'en donne aucun : le niveau de l'île reste affiché.
 */
export function phenomenesGardes(valeur: unknown): PhenomeneVigilance[] {
  if (valeur === undefined) return [];
  if (Array.isArray(valeur) && valeur.every(estPhenomeneGarde)) return valeur;
  console.warn("[vigilance] phénomènes gardés illisibles");
  return [];
}
