import { Lien } from "@/components/langue/Lien";
import type { Changement } from "@/lib/fil/changements";
import { nomIle, trouverIle } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { TYPES_ALERTE } from "@/lib/nhc/alertes";
import { formaterHeureAntilles } from "@/lib/nhc/fraicheur";
import { estCode } from "@/lib/nhc/watches";
import { FIL } from "@/lib/textes/fil";
import { estNiveau, infoNiveau } from "@/lib/vigilance/niveaux";

/** La phrase d'un changement, ou null pour une île ou un niveau inconnus : jamais de ligne devinée. */
function phrase({ ile: slug, source, sorte, niveau }: Changement, langue: Langue): string | null {
  const textes = FIL[langue];
  const ile = trouverIle(slug);
  if (!ile) return null;
  const nom = nomIle(ile, langue);
  if (source === "meteo-france" && estNiveau(niveau)) {
    const { libelle } = infoNiveau(niveau, langue);
    return sorte === "debut" ? textes.vigilance(nom, libelle) : textes.finVigilance(nom, libelle);
  }
  if (source === "nhc" && estCode(niveau)) {
    const { libelle, origine, nature } = TYPES_ALERTE[niveau];
    return sorte === "debut" ? textes.alerteNhc(nom, libelle, origine) : textes.finAlerteNhc(nom, libelle, origine, nature);
  }
  return null;
}

/**
 * US-29 (#202) : les lignes du fil de ce qui a changé, dans l'ordre reçu (du plus récent au plus
 * ancien), jusqu'à `limite`. Chaque ligne porte sa source et son heure, et mène à la page de l'île.
 * Sans titre ni encadré : l'accueil (et le bloc de chaque île, US-24) l'insère sous son propre titre.
 */
export function ListeChangements({ changements, limite, langue }: { changements: Changement[]; limite?: number; langue: Langue }) {
  const textes = FIL[langue];
  const lignes = changements
    .map((changement) => ({ changement, texte: phrase(changement, langue) }))
    .filter((ligne): ligne is { changement: Changement; texte: string } => ligne.texte !== null)
    .slice(0, limite);
  return (
    <ul className="flex flex-col">
      {lignes.map(({ changement, texte }) => (
        <li key={changement.id} className="border-b border-soft last:border-b-0">
          <Lien href={`/iles/${changement.ile}`} className="flex min-h-11 flex-col justify-center gap-0.5 py-3">
            <span className="text-base font-bold">{texte}</span>
            <span className="text-sm text-muted tabular-nums">
              {textes.ligneSource(textes.sources[changement.source], formaterHeureAntilles(changement.heure, langue))}
            </span>
          </Lien>
        </li>
      ))}
    </ul>
  );
}
