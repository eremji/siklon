import { Lien } from "@/components/langue/Lien";
import { PassageEnMots } from "@/components/menace/PassageEnMots";
import { consigneIle } from "@/lib/accueil/consigneIle";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { ordreDesIles } from "@/lib/gravite";
import { type Ile, nomIle, nomVille } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { phrasePassage } from "@/lib/menace/phrasePassage";
import { evaluerMenaces } from "@/lib/nhc/menace";
import { ECHEANCE_MAX_H, type PositionsPrevues } from "@/lib/nhc/positions";
import type { SystemeActif } from "@/lib/nhc/systemes";
import type { AlerteIle } from "@/lib/partage/ile";
import { ACCUEIL } from "@/lib/textes/accueil";
import { PASSAGE } from "@/lib/textes/passage";
import { SYSTEMES } from "@/lib/textes/systemes";

interface Proprietes {
  systeme: Pick<SystemeActif, "id" | "nom">;
  positions: Record<string, PositionsPrevues>;
  maintenant: Date;
  langue: Langue;
}

/** Ce système hors du rayon de surveillance de l'île, ou sans trajectoire prévue : la phrase qui le dit. */
function sansPassage(ile: Ile, { systeme, positions, langue }: Proprietes): string {
  const textes = SYSTEMES[langue].fiche.pourVosIles;
  if (!positions[systeme.id]) return textes.sansPrevision(systeme.nom);
  return textes.horsRayon(systeme.nom, RADIUS_WATCH_KM, nomVille(ile, langue), ECHEANCE_MAX_H / 24);
}

/** Une ligne par île : niveau écrit sur sa couleur, nom et consigne, passage de ce système, source. */
function LigneIleSysteme({ ile, alerte, ...proprietes }: Proprietes & { ile: Ile; alerte: AlerteIle }) {
  const { systeme, positions, maintenant, langue } = proprietes;
  const nom = nomIle(ile, langue);
  const bloc = consigneIle(alerte, langue, nom);
  const [menace] = evaluerMenaces(ile, [systeme], positions).menaces;
  const phrase = menace && phrasePassage(ile, systeme.nom, positions[systeme.id]!, maintenant, langue);
  const passage = menace && phrase ? `${phrase} ${ACCUEIL[langue].autres.estimation(menace.avis.numero)}` : sansPassage(ile, proprietes);
  return (
    <li className="border-b border-soft">
      <Lien
        href={`/iles/${ile.slug}`}
        className="flex min-h-16 items-center gap-3 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span className="flex flex-1 flex-col items-start gap-1">
          <span className={`rounded-md px-2 py-0.5 text-sm font-bold ${bloc.couleur}`}>{bloc.niveau}</span>
          <span className="text-base">
            <b>{nom}</b> · {bloc.consigne}
          </span>
          <span className="text-sm">{passage}</span>
          <span className="text-sm text-muted">{bloc.source}</span>
        </span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m9 6 6 6-6 6" />
        </svg>
      </Lien>
    </li>
  );
}

/**
 * US-27 (#200), livraison 2 : « Pour vos îles » sur la fiche d'un système. Une île suivie : la
 * chronologie en mots de ce système (US-25). Plusieurs : une ligne par île, de la plus menacée à la
 * moins menacée (`ordreDesIles`, départagées par le passage de ce système), qui ouvre la page de l'île.
 * La mise en page G de la fiche (#206) reprendra ce bloc.
 */
export function PourVosIles({ iles, ...proprietes }: Proprietes & { iles: { ile: Ile; alerte: AlerteIle }[] }) {
  const { systeme, positions, maintenant, langue } = proprietes;
  if (iles.length === 0) return null;
  const titre = SYSTEMES[langue].fiche.pourVosIles.titre;
  const classees = ordreDesIles(iles, [systeme], positions);
  const [seule] = classees;
  const prevision = positions[systeme.id];
  const unique = classees.length === 1 && seule;
  return (
    <section aria-labelledby="titre-pour-vos-iles" className="flex flex-col gap-2">
      <h2 id="titre-pour-vos-iles" className="text-xl font-bold">
        {titre}
      </h2>
      {unique ? (
        prevision && evaluerMenaces(seule.ile, [systeme], positions).menaces.length > 0 ? (
          <PassageEnMots ile={seule.ile} systeme={systeme} prevision={prevision} maintenant={maintenant} langue={langue} titre="h3" />
        ) : (
          <p className="rounded-2xl bg-surface p-4 text-base">{sansPassage(seule.ile, proprietes)}</p>
        )
      ) : (
        <>
          <ul className="flex flex-col">
            {classees.map(({ ile, alerte }) => (
              <LigneIleSysteme key={ile.slug} ile={ile} alerte={alerte} {...proprietes} />
            ))}
          </ul>
          <p className="text-sm text-muted">
            {PASSAGE[langue].incertitude} {ACCUEIL[langue].autres.ordre}
          </p>
        </>
      )}
    </section>
  );
}
