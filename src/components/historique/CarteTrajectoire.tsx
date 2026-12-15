import { RADIUS_IMPACT_KM } from "@/lib/constantes";
import type { PointHurdat2 } from "@/lib/hurdat2/parseur";
import { cotesDansCadre } from "@/lib/historique/cotes";
import { cadrer, creerProjection, pasGrille } from "@/lib/historique/projection";
import { type Ile, nomIle, nomVille } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { HISTORIQUE } from "@/lib/textes/historique";

const LARGEUR = 600;
// Le SVG est réduit à ~360–420 px de large : 20 unités donnent un texte d'environ 12–14 px.
const TEXTE_GRILLE = 20;
const TEXTE_ILE = 24;

const multiples = (min: number, max: number) => {
  const pas = pasGrille(max - min);
  const valeurs: number[] = [];
  for (let v = Math.ceil(min / pas) * pas; v <= max; v += pas) valeurs.push(v);
  return valeurs;
};

/**
 * Carte schématique en SVG, rendue côté serveur : légère en 3G, sans bibliothèque de carte.
 * Contraste (US-15) : tracé à l'encre sur un liseré couleur mer, points bordés de mer, pour garder 3:1 sur les terres.
 */
export function CarteTrajectoire({
  titre,
  points,
  ile,
  langue,
}: {
  titre: string;
  points: readonly PointHurdat2[];
  ile?: Ile;
  langue: Langue;
}) {
  const textes = HISTORIQUE[langue].carte;
  const reference = ile?.pointReference;
  const cadre = cadrer(reference ? [...points, reference] : points, { marge: 2, ecartMin: 8 });
  const { hauteur, projeter, kmVersUnites } = creerProjection(cadre, LARGEUR);
  const trace = points.map((p) => projeter(p)).map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`);
  const terres = cotesDansCadre(cadre).map((anneau) =>
    anneau.map(([lon, lat], i) => {
      const { x, y } = projeter({ lat, lon });
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join("") + "Z",
  );
  const ileSurCarte = reference ? projeter(reference) : null;
  const etiquetteAGauche = ileSurCarte !== null && ileSurCarte.x > LARGEUR * 0.6;
  const ville = ile ? nomVille(ile, langue) : "";
  const description = textes.description(titre, points.length, ile ? nomIle(ile, langue) : null);

  return (
    <figure className="flex flex-col gap-2">
      <svg
        role="img"
        aria-label={description}
        viewBox={`0 0 ${LARGEUR} ${hauteur.toFixed(1)}`}
        className="h-auto w-full rounded-2xl border border-soft"
      >
        <rect width={LARGEUR} height={hauteur} fill="var(--map-sea)" />
        {terres.map((d, i) => (
          <path key={i} data-cote d={d} fill="var(--map-land)" />
        ))}
        {multiples(cadre.latMin, cadre.latMax).map((lat) => {
          const { y } = projeter({ lat, lon: cadre.lonMin });
          return (
            <g key={`lat${lat}`}>
              <line x1={0} x2={LARGEUR} y1={y} y2={y} stroke="var(--field)" strokeWidth={0.5} strokeDasharray="2 4" />
              <text x={6} y={y - 6} fontSize={TEXTE_GRILLE} fill="var(--text-2)" stroke="var(--map-sea)" strokeWidth={5} paintOrder="stroke">
                {Math.abs(lat)}° {lat < 0 ? "S" : "N"}
              </text>
            </g>
          );
        })}
        {multiples(cadre.lonMin, cadre.lonMax).map((lon) => {
          const { x } = projeter({ lat: cadre.latMin, lon });
          return (
            <g key={`lon${lon}`}>
              <line x1={x} x2={x} y1={0} y2={hauteur} stroke="var(--field)" strokeWidth={0.5} strokeDasharray="2 4" />
              {x < LARGEUR - 3 * TEXTE_GRILLE && (
                <text x={x + 6} y={hauteur - 8} fontSize={TEXTE_GRILLE} fill="var(--text-2)" stroke="var(--map-sea)" strokeWidth={5} paintOrder="stroke">
                  {Math.abs(lon)}° {lon < 0 ? textes.ouest : "E"}
                </text>
              )}
            </g>
          );
        })}
        {/* Liseré couleur mer sous le tracé : la trajectoire reste lisible au-dessus des terres. */}
        <polyline points={trace.join(" ")} fill="none" stroke="var(--map-sea)" strokeWidth={6} strokeLinejoin="round" />
        <polyline
          data-trace
          points={trace.join(" ")}
          fill="none"
          stroke="var(--text)"
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        {points.map((point) => {
          const { x, y } = projeter(point);
          return point.statut === "HU" ? (
            <rect
              key={point.horodatage.getTime()}
              data-point="ouragan"
              x={x - 5}
              y={y - 5}
              width={10}
              height={10}
              fill="var(--danger)"
              stroke="var(--map-sea)"
              strokeWidth={2}
            />
          ) : (
            <circle
              key={point.horodatage.getTime()}
              data-point="autre"
              cx={x}
              cy={y}
              r={4.5}
              fill="var(--text-2)"
              stroke="var(--map-sea)"
              strokeWidth={2}
            />
          );
        })}
        {reference && ileSurCarte && (
          <g>
            <circle
              data-rayon-impact
              cx={ileSurCarte.x}
              cy={ileSurCarte.y}
              r={kmVersUnites(RADIUS_IMPACT_KM)}
              fill="none"
              stroke="var(--map-land-hi)"
              strokeWidth={1.5}
              strokeDasharray="6 4"
            />
            <circle cx={ileSurCarte.x} cy={ileSurCarte.y} r={7} fill="var(--map-land-hi)" stroke="var(--map-sea)" strokeWidth={2} />
            <text
              x={ileSurCarte.x + (etiquetteAGauche ? -12 : 12)}
              y={ileSurCarte.y - 12}
              textAnchor={etiquetteAGauche ? "end" : "start"}
              fontSize={TEXTE_ILE}
              fontWeight={700}
              fill="var(--text)" stroke="var(--map-sea)" strokeWidth={6} paintOrder="stroke"
            >
              {ville}
            </text>
          </g>
        )}
      </svg>
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        <span className="flex items-center gap-1">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12">
            <rect x="1" y="1" width="10" height="10" fill="var(--danger)" />
          </svg>
          {textes.carre}
        </span>
        <span className="flex items-center gap-1">
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12">
            <circle cx="6" cy="6" r="4.5" fill="var(--text-2)" />
          </svg>
          {textes.rond}
        </span>
        {reference && (
          <span>{textes.cercle(RADIUS_IMPACT_KM, ville)}</span>
        )}
      </figcaption>
    </figure>
  );
}
