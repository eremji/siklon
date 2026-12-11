// Carte des trajectoires d'une saison (US-18, livraison 2), en SVG rendu côté serveur comme la carte
// d'une fiche historique. Couleurs décidées le 2026-12-09 : tempête en encre, ouragan en rouge, ouragan
// majeur en rouge plus épais ; le nom et la catégorie s'écrivent près de chaque trace (jamais la
// couleur seule), placés selon la règle validée le 2026-12-11 (voir lib/saisons/etiquettes).
import { cotesDansCadre } from "@/lib/historique/cotes";
import { nomTempete } from "@/lib/historique/formatage";
import { cadrer, creerProjection } from "@/lib/historique/projection";
import type { Langue } from "@/lib/langues";
import type { SystemeBilan } from "@/lib/saisons/bilan";
import { placerEtiquettes } from "@/lib/saisons/etiquettes";
import { SAISONS } from "@/lib/textes/saisons";

const LARGEUR = 600;
// Le SVG est réduit à ~360–420 px de large : 20 unités donnent un texte d'environ 12–14 px.
const TEXTE_NOM = 20;
// Largeur moyenne d'un caractère, en fraction de la taille du texte : estimation prudente.
const CHASSE = 0.6;
const TRAIT = 2.5;
const TRAIT_MAJEUR = 5;

type Intensite = "tempete" | "ouragan" | "majeur";

const intensite = ({ categorie }: SystemeBilan): Intensite =>
  categorie === null || categorie < 1 ? "tempete" : categorie < 3 ? "ouragan" : "majeur";

const STYLE: Record<Intensite, { couleur: string; epaisseur: number }> = {
  tempete: { couleur: "var(--text)", epaisseur: TRAIT },
  ouragan: { couleur: "var(--danger)", epaisseur: TRAIT },
  majeur: { couleur: "var(--danger)", epaisseur: TRAIT_MAJEUR },
};

export function CarteSaison({ langue, annee, systemes }: { langue: Langue; annee: number; systemes: readonly SystemeBilan[] }) {
  if (systemes.length === 0) return null;
  const textes = SAISONS[langue].carte;
  const cadre = cadrer(systemes.flatMap((s) => s.trace), { marge: 2, ecartMin: 8 });
  const { hauteur, projeter } = creerProjection(cadre, LARGEUR);
  const terres = cotesDansCadre(cadre).map(
    (anneau) =>
      anneau
        .map(([lon, lat], i) => {
          const { x, y } = projeter({ lat, lon });
          return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join("") + "Z",
  );

  const etiquettes = new Map(
    systemes.map((s) => [s.id, textes.etiquette(nomTempete(s.nom, s.id, langue), s.categorie)] as const),
  );
  // Le système le plus fort place son nom en premier.
  const parForce = [...systemes].sort((a, b) => (b.categorie ?? -2) - (a.categorie ?? -2) || (b.ventMaxKt ?? 0) - (a.ventMaxKt ?? 0));
  const placees = placerEtiquettes(
    parForce.map((s) => ({
      id: s.id,
      ...projeter(s.pointMax),
      largeur: etiquettes.get(s.id)!.length * TEXTE_NOM * CHASSE,
      hauteur: TEXTE_NOM,
    })),
    { largeur: LARGEUR, hauteur },
  );
  const omis = systemes.length - placees.size;

  return (
    <figure className="flex flex-col gap-2">
      <svg
        role="img"
        aria-label={textes.description(annee, systemes.length)}
        viewBox={`0 0 ${LARGEUR} ${hauteur.toFixed(1)}`}
        className="h-auto w-full rounded-2xl"
      >
        <rect width={LARGEUR} height={hauteur} fill="var(--map-sea)" />
        {terres.map((d, i) => (
          <path key={i} data-cote d={d} fill="var(--map-land)" />
        ))}
        {systemes.map((s) => {
          const { couleur, epaisseur } = STYLE[intensite(s)];
          const trace = s.trace.map((p) => projeter(p)).map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
          const max = projeter(s.pointMax);
          return (
            <g key={s.id}>
              {/* Liseré couleur mer : chaque trace reste lisible là où elle en croise une autre ou passe sur une terre. */}
              <polyline points={trace} fill="none" stroke="var(--map-sea)" strokeWidth={epaisseur + 3} strokeLinejoin="round" />
              <polyline
                data-trace
                data-intensite={intensite(s)}
                points={trace}
                fill="none"
                stroke={couleur}
                strokeWidth={epaisseur}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              <circle cx={max.x} cy={max.y} r={epaisseur + 1.5} fill={couleur} stroke="var(--map-sea)" strokeWidth={2} />
            </g>
          );
        })}
        {systemes.map((s) => {
          const place = placees.get(s.id);
          return (
            place && (
              <text
                key={s.id}
                data-nom
                x={place.x}
                y={place.y}
                textAnchor={place.ancre}
                fontSize={TEXTE_NOM}
                fontWeight={700}
                fill="var(--text)"
                stroke="var(--map-sea)"
                strokeWidth={5}
                paintOrder="stroke"
              >
                {etiquettes.get(s.id)}
              </text>
            )
          );
        })}
      </svg>
      <figcaption className="flex flex-col gap-1 text-sm text-muted">
        <span className="flex flex-wrap gap-x-4 gap-y-1">
          {(["tempete", "ouragan", "majeur"] as const).map((cle) => (
            <span key={cle} className="flex items-center gap-1">
              <svg aria-hidden="true" width="20" height="12" viewBox="0 0 20 12">
                <line x1="1" y1="6" x2="19" y2="6" stroke={STYLE[cle].couleur} strokeWidth={STYLE[cle].epaisseur} strokeLinecap="round" />
              </svg>
              {textes[cle]}
            </span>
          ))}
        </span>
        {omis > 0 && <span>{textes.omis(omis)}</span>}
      </figcaption>
    </figure>
  );
}
