import { Pastille } from "@/components/systemes/Pastille";
import type { SystemeActif } from "@/lib/nhc/systemes";

// Marqueur d'un système, sur la carte interactive comme sur la carte simplifiée :
// la pastille est centrée sur la position ; le nom déborde à sa droite.
export function MarqueurSysteme({ systeme }: { systeme: SystemeActif }) {
  return (
    <div className="relative">
      <Pastille systeme={systeme} petite />
      <span className="absolute top-1/2 left-full ml-1 -translate-y-1/2 rounded-full bg-surface px-2 py-0.5 text-sm font-bold whitespace-nowrap text-foreground">
        {systeme.nom}
      </span>
    </div>
  );
}
