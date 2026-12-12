"use client";
import { useLangue } from "@/components/langue/ContexteLangue";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { nomVille } from "@/lib/iles";
import { SYSTEMES } from "@/lib/textes/systemes";
import { useIleCarte } from "./ContexteIleCarte";

// US-28 (#201) : ce que représente le cercle pointillé de la carte.
export function LegendeCercle() {
  const langue = useLangue();
  const { choisie } = useIleCarte();
  if (!choisie) return null;
  return (
    <p className="text-base text-muted">
      {SYSTEMES[langue].carte.cercle(nomVille(choisie, langue), RADIUS_WATCH_KM)}
    </p>
  );
}
