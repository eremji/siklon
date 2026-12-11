import { useLangue } from "@/components/langue/ContexteLangue";
import { emprise, pointsAMontrer } from "@/lib/carte/emprise";
import { cadrageIle, cercleSurveillance } from "@/lib/carte/surveillance";
import { type Zone, cadreSvg, placerEtiquettes } from "@/lib/carte/simplifiee";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { ILES, nomIle } from "@/lib/iles";
import type { Prevision } from "@/lib/nhc/previsions";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { SYSTEMES } from "@/lib/textes/systemes";
import { useIleCarte } from "./ContexteIleCarte";
import { MarqueurSysteme } from "./MarqueurSysteme";

// Tailles en unités SVG (une unité vaut environ un pixel sur un téléphone).
const TAILLE_TEXTE = 12;
const LARGEUR_CARACTERE = 0.6 * TAILLE_TEXTE;
// Pastille de 32 px, son nom à droite en 14 px gras.
const PASTILLE = 36;
const largeurNomSysteme = (nom: string) => 4 + 16 + nom.length * 8.5;
const POINT = 3;
// Anneaux de l'île choisie et des autres îles suivies (US-28).
const ANNEAU = 9;
const REPERE = 6;

const AUCUNE_PREVISION: Record<string, Prevision> = {};
const arrondi = (n: number) => Math.round(n * 10) / 10;

// Carte de secours (US-14, DESIGN.md « Carte ») : un dessin léger, sans bibliothèque ni tuile,
// quand la carte interactive ne se charge pas ou que la connexion est trop faible.
export function CarteSimplifiee({
  systemes,
  previsions = AUCUNE_PREVISION,
  terres = "",
  terresParIle,
}: {
  systemes: SystemeActif[];
  previsions?: Record<string, Prevision>;
  // Côtes visibles, en chemin SVG déjà projeté : calculées sur le serveur (lib/carte/terres.ts),
  // pour ne jamais envoyer le fichier des côtes au navigateur (US-23).
  terres?: string;
  // Les mêmes côtes dans le cadre de chaque île à choisir, par identifiant d'île (US-28).
  terresParIle?: Record<string, string>;
}) {
  const langue = useLangue();
  const { iles: suivies, choisie } = useIleCarte();
  const liste = Object.values(previsions);
  // US-28 : même cadre que la carte interactive, centré sur l'île choisie.
  const cadre = cadreSvg(choisie ? cadrageIle(choisie, systemes, previsions) : emprise(pointsAMontrer(systemes, liste)));
  const cotes = choisie ? terresParIle?.[choisie.slug] : terres;
  const { largeur, hauteur, projeter } = cadre;

  const marqueurs = systemes.map((systeme) => ({ systeme, ...projeter(systeme.longitude, systeme.latitude) }));
  // L'île choisie d'abord : son nom prend la première place libre.
  const iles = [...ILES].sort((a, b) => Number(b === choisie) - Number(a === choisie)).map((ile) => ({
    ile,
    repere: ile === choisie ? ("choisie" as const) : suivies.includes(ile) ? ("suivie" as const) : null,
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
    ...iles.map(({ x, y, repere }) => {
      const rayon = repere === "choisie" ? ANNEAU : POINT;
      return { x: x - rayon, y: y - rayon, largeur: 2 * rayon, hauteur: 2 * rayon };
    }),
  ];
  const noms = new Map(iles.map(({ ile, nom }) => [ile.slug, nom]));
  const etiquettes = placerEtiquettes(
    iles.map(({ ile, nom, repere, x, y }) => ({
      id: ile.slug,
      x,
      y,
      largeur: nom.length * LARGEUR_CARACTERE,
      ecart: repere === "choisie" ? ANNEAU + 4 : undefined,
    })),
    occupees,
    cadre,
  );
  const cercle =
    choisie &&
    cercleSurveillance(choisie.pointReference, RADIUS_WATCH_KM)
      .map(([longitude, latitude]) => projeter(longitude, latitude))
      .map(({ x, y }) => `${arrondi(x)},${arrondi(y)}`)
      .join(" ");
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
        {cotes && <path data-terres d={cotes} className="fill-land" />}
        {cercle && (
          <g className="fill-none">
            <polygon points={cercle} className="stroke-surface" strokeWidth={4} vectorEffect="non-scaling-stroke" />
            <polygon
              data-cercle
              points={cercle}
              className="stroke-muted"
              strokeWidth={2}
              strokeDasharray="4 3"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        )}
        {traces.map((points, i) => (
          <g key={i} className="fill-none" strokeLinecap="round" strokeLinejoin="round">
            <polyline points={points} className="stroke-surface" strokeWidth={5} vectorEffect="non-scaling-stroke" />
            <polyline points={points} className="stroke-foreground" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </g>
        ))}
        {iles.map(({ ile, x, y }) => (
          <circle key={ile.slug} cx={arrondi(x)} cy={arrondi(y)} r={POINT} className="fill-foreground" />
        ))}
        {iles.map(
          ({ ile, repere, x, y }) =>
            repere && (
              <circle
                key={ile.slug}
                data-repere={repere}
                cx={arrondi(x)}
                cy={arrondi(y)}
                r={repere === "choisie" ? ANNEAU : REPERE}
                strokeWidth={repere === "choisie" ? 3 : 2}
                className="fill-none stroke-accent"
              />
            ),
        )}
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
