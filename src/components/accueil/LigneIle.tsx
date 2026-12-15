import { Lien } from "@/components/langue/Lien";
import { consigneIle } from "@/lib/accueil/consigneIle";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { type Ile, nomIle, nomVille } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { phrasePassage } from "@/lib/menace/phrasePassage";
import type { EtatFlux } from "@/lib/nhc/client";
import { evaluerMenaces, systemeLePlusProche } from "@/lib/nhc/menace";
import { ECHEANCE_MAX_H, type PositionsPrevues } from "@/lib/nhc/positions";
import type { AlerteIle } from "@/lib/partage/ile";
import { ACCUEIL } from "@/lib/textes/accueil";

/** Une ligne sur le système qui passe au plus près de l'île (estimation Siklon), ou null sans système actif. */
function ligneSysteme(ile: Ile, flux: EtatFlux, positions: Record<string, PositionsPrevues>, maintenant: Date, langue: Langue): string | null {
  if (flux.etat !== "ok" || flux.systemes.length === 0) return null;
  const textes = ACCUEIL[langue];
  const { menaces, sansPrevision } = evaluerMenaces(ile, flux.systemes, positions);
  const proche = menaces.find(({ systeme }) => systeme.id === systemeLePlusProche(menaces));
  const phrase = proche && phrasePassage(ile, proche.systeme.nom, positions[proche.systeme.id]!, maintenant, langue);
  if (proche && phrase) return `${phrase} ${textes.autres.estimation(proche.avis.numero)}`;
  const horsRayon = sansPrevision.length > 0 || flux.rejetes > 0 ? textes.systemes.horsRayonIncomplet : textes.systemes.horsRayon;
  return horsRayon(RADIUS_WATCH_KM, nomVille(ile, langue), ECHEANCE_MAX_H / 24);
}

/**
 * US-27 (#200) : une île suivie sous « Vos autres îles », en ligne compacte : niveau écrit sur sa
 * couleur, nom et consigne, une ligne sur le système, source et heure. La ligne ouvre la page de l'île.
 */
export function LigneIle({ ile, alerte, flux, positions, maintenant, langue }: {
  ile: Ile;
  alerte: AlerteIle;
  flux: EtatFlux;
  positions: Record<string, PositionsPrevues>;
  maintenant: Date;
  langue: Langue;
}) {
  const nom = nomIle(ile, langue);
  const bloc = consigneIle(alerte, langue, nom);
  const systeme = ligneSysteme(ile, flux, positions, maintenant, langue);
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
          {systeme && <span className="text-sm text-muted">{systeme}</span>}
          <span className="text-sm text-muted">{bloc.source}</span>
        </span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m9 6 6 6-6 6" />
        </svg>
      </Lien>
    </li>
  );
}
