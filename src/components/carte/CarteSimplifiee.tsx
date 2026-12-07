import { useLangue } from "@/components/langue/ContexteLangue";
import { emprise, pointsAMontrer } from "@/lib/carte/emprise";
import { type Zone, cadreSvg, placerEtiquettes } from "@/lib/carte/simplifiee";
import { ILES, nomIle } from "@/lib/iles";
import type { Prevision } from "@/lib/nhc/previsions";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { SYSTEMES } from "@/lib/textes/systemes";
import { MarqueurSysteme } from "./MarqueurSysteme";

// Tailles en unités SVG (une unité vaut environ un pixel sur un téléphone).
const TAILLE_TEXTE = 12;
const LARGEUR_CARACTERE = 0.6 * TAILLE_TEXTE;
// Pastille de 32 px, son nom à droite en 14 px gras.
const PASTILLE = 36;
const largeurNomSysteme = (nom: string) => 4 + 16 + nom.length * 8.5;
const POINT = 3;

const AUCUNE_PREVISION: Record<string, Prevision> = {};
const arrondi = (n: number) => Math.round(n * 10) / 10;

// Carte de secours (US-14, DESIGN.md « Carte ») : un dessin léger, sans bibliothèque ni tuile,
// quand la carte interactive ne se charge pas ou que la connexion est trop faible.
export function CarteSimplifiee({
  systemes,
  previsions = AUCUNE_PREVISION,
  terres = "",
}: {
  systemes: SystemeActif[];
  previsions?: Record<string, Prevision>;
  // Côtes visibles, en chemin SVG déjà projeté : calculées sur le serveur (lib/carte/terres.ts),
  // pour ne jamais envoyer le fichier des côtes au navigateur (US-23).
  terres?: string;
}) {
  const langue = useLangue();
  const liste = Object.values(previsions);
  const cadre = cadreSvg(emprise(pointsAMontrer(systemes, liste)));
  const { largeur, hauteur, projeter } = cadre;

  const marqueurs = systemes.map((systeme) => ({ systeme, ...projeter(systeme.longitude, systeme.latitude) }));
  const iles = ILES.map((ile) => ({
    ile,
    nom: nomIle(ile, langue),
    ...projeter(ile.pointReference.lon, ile.pointReference.lat),
  }));
  const occupees: Zone[] = [
    ...marqueurs.map(({ systeme, x, y }) => ({
      x: x - PASTILLE / 2,
      y: y - PASTILLE / 2,
      largeur: PASTILLE + largeurNomSysteme(systeme.nom),
      hauteur: PASTILLE,
    })),
    ...iles.map(({ x, y }) => ({ x: x - POINT, y: y - POINT, largeur: 2 * POINT, hauteur: 2 * POINT })),
  ];
  const noms = new Map(iles.map(({ ile, nom }) => [ile.slug, nom]));
  const etiquettes = placerEtiquettes(
    iles.map(({ ile, nom, x, y }) => ({ id: ile.slug, x, y, largeur: nom.length * LARGEUR_CARACTERE })),
    occupees,
    cadre,
  );
  const traces = liste.flatMap((prevision) =>
    prevision.trajectoire.map((ligne) =>
      ligne
        .map(([longitude, latitude]) => projeter(longitude, latitude))
        .map(({ x, y }) => `${arrondi(x)},${arrondi(y)}`)
        .join(" "),
    ),
  );

  return (
    <div
      role="img"
      aria-label={SYSTEMES[langue].carte.simplifiee}
      className="relative w-full overflow-hidden rounded-2xl bg-sea"
      style={{ aspectRatio: `${largeur} / ${arrondi(hauteur)}` }}
    >
      <svg viewBox={`0 0 ${largeur} ${arrondi(hauteur)}`} className="absolute inset-0 size-full" aria-hidden="true">
        {terres && <path data-terres d={terres} className="fill-land" />}
        {traces.map((points, i) => (
          <g key={i} className="fill-none" strokeLinecap="round" strokeLinejoin="round">
            <polyline points={points} className="stroke-surface" strokeWidth={5} vectorEffect="non-scaling-stroke" />
            <polyline points={points} className="stroke-foreground" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        {iles.map(({ ile, x, y }) => (
          <circle key={ile.slug} cx={arrondi(x)} cy={arrondi(y)} r={POINT} className="fill-foreground" />
        ))}
        {etiquettes.map(({ id, cote, x, y }) => (
          <text
            key={id}
            x={arrondi(x)}
            y={arrondi(y)}
            fontSize={TAILLE_TEXTE}
            textAnchor={cote === "droite" ? "start" : cote === "gauche" ? "end" : "middle"}
            dominantBaseline="central"
            paintOrder="stroke"
            strokeWidth={3}
            className="fill-foreground stroke-sea font-bold"
          >
            {noms.get(id)}
          </text>
        ))}
      </svg>
      {marqueurs.map(({ systeme, x, y }) => (
        <div
          key={systeme.id}
          data-systeme={systeme.id}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${arrondi((x / largeur) * 100)}%`, top: `${arrondi((y / hauteur) * 100)}%` }}
        >
          <MarqueurSysteme systeme={systeme} />
        </div>
      ))}
    </div>
  );
}
