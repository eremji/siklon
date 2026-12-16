import { Pastille } from "@/components/systemes/Pastille";
import type { SystemeActif } from "@/lib/nhc/systemes";

// Marqueur d'un système, sur la carte interactive comme sur la carte simplifiée :
// la pastille est centrée sur la position ; le nom déborde à sa droite. Le liseré couleur mer détache
// le contour de la pastille des terres, où il n'a que 1,0 à 1,5:1 (3:1, US-15 ; #206).
export function MarqueurSysteme({ systeme }: { systeme: SystemeActif }) {
  return (
    <div className="relative">
      <span data-pastille className="block rounded-full ring-2 ring-sea">
        <Pastille systeme={systeme} petite />
      </span>
      <span className="absolute top-1/2 left-full ml-1 -translate-y-1/2 rounded-full bg-surface px-2 py-0.5 text-sm font-bold whitespace-nowrap text-foreground">
        {systeme.nom}
      </span>
    </div>
  );
}
