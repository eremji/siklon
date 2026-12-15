// Icônes en trait des phénomènes de la vigilance (US-30, DESIGN.md « Phénomènes ») : décoratives,
// le nom du phénomène est toujours écrit à côté.
import type { Phenomene } from "@/lib/vigilance/phenomenes";

const TRAIT = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const TRACES: Record<Phenomene, string[]> = {
  // Trois filets d'air, deux enroulés.
  vent: ["M3 8h10a3 3 0 1 0-3-3", "M3 12h15a3 3 0 1 1-3 3", "M3 16h6"],
  // Un nuage et un éclair.
  "pluie-orages": ["M7 15a4 4 0 1 1 .9-7.9A5 5 0 0 1 17.6 8.1 3.5 3.5 0 0 1 17 15", "M12.5 12l-2 4h3l-2 4"],
  // Deux vagues au-dessus du niveau de la mer.
  "vagues-submersion": ["M2 8c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3.5-1.5 5 0", "M2 14c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3.5-1.5 5 0", "M2 20h20"],
  // Le symbole du cyclone : un œil et deux bras.
  cyclone: ["M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6", "M12 9c0-3.5 2.5-6 7-6", "M12 15c0 3.5-2.5 6-7 6"],
};

export function IconePhenomene({ phenomene, taille = 24 }: { phenomene: Phenomene; taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0" {...TRAIT}>
      {TRACES[phenomene].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
