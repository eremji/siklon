// Arrêtés de catastrophe naturelle (US-20) : section « Arrêtés de catastrophe naturelle » de SPEC.md.
import type { Ile } from "../iles";

/**
 * Codes `num_risque_jo` de la base GASPAR retenus pour un cyclone : vents cycloniques, chocs mécaniques
 * liés à l'action des vagues, inondations et/ou coulées de boue.
 */
export const TYPES_CATNAT = ["VCY", "CMV", "ICB"] as const;
export type TypeCatnat = (typeof TYPES_CATNAT)[number];

export const estTypeCatnat = (code: string): code is TypeCatnat => (TYPES_CATNAT as readonly string[]).includes(code);

// Anciens codes, du temps où Saint-Barthélemy et Saint-Martin étaient des communes de Guadeloupe (avant 2007).
const ANCIENS_CODES: Readonly<Record<string, string>> = { "97123": "saint-barthelemy", "97127": "saint-martin" };

const DEPARTEMENTS: Readonly<Record<string, string>> = {
  "971": "guadeloupe",
  "972": "martinique",
  "977": "saint-barthelemy",
  "978": "saint-martin",
};

/** Île d'une commune, d'après son code INSEE, ou null si elle n'est pas aux Antilles françaises. */
export function ileDeCommune(code: string): string | null {
  if (!/^\d{5}$/.test(code)) return null;
  return ANCIENS_CODES[code] ?? DEPARTEMENTS[code.slice(0, 3)] ?? null;
}

/** Le régime des catastrophes naturelles s'applique à l'île : îles françaises (vigilance Météo-France). */
export const ileCatnat = (ile: Ile): boolean => ile.alerte.source === "meteo-france";
