import { ListeChangements } from "@/components/fil/ListeChangements";
import { Lien } from "@/components/langue/Lien";
import { type Changement, type FiltreFil, filtrerChangements } from "@/lib/fil/changements";
import { type Ile, nomAvecArticle, nomIle } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { libelleHeureAntilles } from "@/lib/nhc/fraicheur";
import { FIL } from "@/lib/textes/fil";

/** Un système du fil et son nom : celui du flux NHC s'il est actif, sinon son identifiant NHC. */
export interface SystemeDuFil {
  id: string;
  nom: string;
}

const egal = (a: FiltreFil, b: FiltreFil) => JSON.stringify(a) === JSON.stringify(b);

function adresse(filtre: FiltreFil): string {
  if (filtre.sorte === "ile") return `/alertes?ile=${filtre.ile}`;
  if (filtre.sorte === "systeme") return `/alertes?systeme=${filtre.systemeId}`;
  return "/alertes";
}

/**
 * US-29 (#202), livraison 2 : l'onglet Alertes. Le fil complet des changements des îles affichées,
 * du plus récent au plus ancien, et ses filtres : Tout, une île (s'il y en a plusieurs), un système.
 * Les filtres sont des liens : l'adresse garde le choix, sans script. `horsSuivi` : île demandée par
 * l'adresse sans être suivie (#206), placée en dernier dans `iles` ; sa pastille s'affiche toujours.
 */
export function FilAlertes({ iles, systemes, changements, filtre, langue, horsSuivi }: {
  iles: Ile[];
  systemes: SystemeDuFil[];
  /** Tous les changements des îles, du plus récent au plus ancien ; null si l'historique est illisible. */
  changements: Changement[] | null;
  filtre: FiltreFil;
  langue: Langue;
  horsSuivi?: Ile;
}) {
  const textes = FIL[langue];
  const { onglet } = textes;
  if (iles.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-base">{onglet.sansIle}</p>
        <Lien href="/" className="flex min-h-11 items-center self-start text-base font-bold text-accent underline underline-offset-4">
          {onglet.choisir}
        </Lien>
      </div>
    );
  }
  const avertissement = horsSuivi && <p className="text-base">{onglet.horsSuivi(nomAvecArticle(horsSuivi, langue))}</p>;
  if (changements === null || changements.length === 0) {
    return (
      <>
        {avertissement}
        <p className="text-base">{changements === null ? onglet.indisponible : onglet.aucun}</p>
      </>
    );
  }
  const choix: { filtre: FiltreFil; libelle: string }[] = [
    { filtre: { sorte: "tout" }, libelle: onglet.tout },
    ...(iles.length > 1 || horsSuivi ? iles.map((ile) => ({ filtre: { sorte: "ile", ile: ile.slug } as const, libelle: nomIle(ile, langue) })) : []),
    ...systemes.map(({ id, nom }) => ({ filtre: { sorte: "systeme", systemeId: id } as const, libelle: nom })),
  ];
  return (
    <>
      {choix.length > 1 && (
        <nav aria-label={onglet.filtres} className="flex flex-wrap gap-2">
          {choix.map(({ filtre: cible, libelle }) => {
            const marque = egal(cible, filtre);
            return (
              <Lien
                key={adresse(cible)}
                href={adresse(cible)}
                aria-current={marque ? "true" : undefined}
                className={`flex min-h-11 items-center rounded-full px-4 text-base font-bold ${
                  marque ? "bg-foreground text-background" : "border-[1.5px] border-muted"
                }`}
              >
                {libelle}
              </Lien>
            );
          })}
        </nav>
      )}
      {avertissement}
      <ListeChangements changements={filtrerChangements(changements, filtre)} nom={onglet.liste} langue={langue} />
      <p className="text-sm text-muted">{textes.heures(libelleHeureAntilles(langue))}</p>
    </>
  );
}
