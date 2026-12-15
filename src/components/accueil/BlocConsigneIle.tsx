import { Lien } from "@/components/langue/Lien";
import { consigneIle } from "@/lib/accueil/consigneIle";
import { type Ile, nomIle } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import type { AlerteIle } from "@/lib/partage/ile";
import { ILES_TEXTES } from "@/lib/textes/iles";

// DESIGN.md « Isobares décoratives » : 7 ellipses concentriques inclinées de -18°, centrées vers le
// bord droit, trait de 1,6 px dans la couleur du texte de la vigilance, à 22 % d'opacité.
function Isobares() {
  return (
    <svg
      data-isobares=""
      aria-hidden="true"
      viewBox="0 0 200 200"
      preserveAspectRatio="xMaxYMid slice"
      className="pointer-events-none absolute -z-10 inset-y-0 right-0 h-full w-2/3 opacity-[0.22]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      vectorEffect="non-scaling-stroke"
    >
      <g transform="rotate(-18 190 100)">
        {[1, 2, 3, 4, 5, 6, 7].map((rang) => (
          <ellipse key={rang} cx="190" cy="100" rx={rang * 26} ry={rang * 16} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    </svg>
  );
}

/**
 * US-24 (#197) : le grand bloc de l'onglet Accueil. Nom de l'île, niveau en toutes lettres, consigne
 * en une phrase, source et heure, à la couleur de la vigilance en cours ; tout le bloc mène à la page
 * de l'île (lien étiré sur le bloc, nommé par son texte pour les lecteurs d'écran).
 */
export function BlocConsigneIle({ ile, alerte, langue, resume }: {
  ile: Ile;
  alerte: AlerteIle;
  langue: Langue;
  /** Écran d'action (US-26) : consigne en plus grand, suivie du délai de la menace et de sa source. */
  resume?: string | null;
}) {
  const nom = nomIle(ile, langue);
  const bloc = consigneIle(alerte, langue, nom);
  return (
    <section aria-label={nom} className={`relative isolate flex flex-col gap-2 overflow-hidden rounded-3xl p-6 ${bloc.couleur}`}>
      {bloc.isobares && <Isobares />}
      <h2 className="text-2xl font-bold">{nom}</h2>
      <p className="font-titre text-4xl font-bold leading-tight">{bloc.niveau}</p>
      {bloc.origine && <p className="text-base font-bold">{bloc.origine}</p>}
      <p className={`font-bold ${resume === undefined ? "text-xl" : "text-2xl"}`}>{bloc.consigne}</p>
      {resume && <p className="text-xl font-bold">{resume}</p>}
      <p className="text-sm">{bloc.source}</p>
      {bloc.echec && <p className="text-sm font-bold">{bloc.echec}</p>}
      <Lien
        href={`/iles/${ile.slug}`}
        className="mt-2 flex min-h-11 items-center self-start text-base font-bold underline underline-offset-4 after:absolute after:inset-0 after:rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
      >
        {ILES_TEXTES[langue].ile.voirPage(nom)}
      </Lien>
    </section>
  );
}
