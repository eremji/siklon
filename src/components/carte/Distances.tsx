"use client";
// US-28 (#201) : distances entre chaque système et la ville de référence de l'île choisie, dans la
// liste des systèmes. C'est l'équivalent texte de la carte : elles suivent l'île choisie au-dessus.
import { useLangue } from "@/components/langue/ContexteLangue";
import { distanceKm } from "@/lib/distance";
import { nomVille } from "@/lib/iles";
import { SYSTEMES } from "@/lib/textes/systemes";
import { useIleCarte } from "./ContexteIleCarte";

export function TitreDistances() {
  const langue = useLangue();
  const { choisie } = useIleCarte();
  if (!choisie) return null;
  return <p className="text-base font-bold">{SYSTEMES[langue].liste.distances(nomVille(choisie, langue))}</p>;
}

export function DistanceSysteme({ latitude, longitude }: { latitude: number; longitude: number }) {
  const langue = useLangue();
  const { choisie } = useIleCarte();
  if (!choisie) return null;
  const { distance, depuis } = SYSTEMES[langue].liste;
  return (
    <span className="shrink-0 text-base font-bold whitespace-nowrap">
      {distance(distanceKm(choisie.pointReference, { lat: latitude, lon: longitude }))}
      <span className="sr-only"> {depuis(nomVille(choisie, langue))}</span>
    </span>
  );
}
