import { Lien } from "@/components/langue/Lien";
import type { Langue } from "@/lib/langues";
import type { BilanAffiche } from "@/lib/saisons/bilans";
import { SAISONS } from "@/lib/textes/saisons";
import { texteSource } from "./SourceSaison";

/**
 * US-18, livraison 3 (décision du 2026-12-16) : en bas de l'accueil, la saison la plus récente en une
 * ligne qui mène à la page « Saisons », avec sa source et son heure. Rien si le bilan est indisponible.
 */
export function ResumeSaison({ affiche, versionHurdat2, langue }: {
  affiche: BilanAffiche;
  /** Version du fichier HURDAT2 importé (AAAA-MM-JJ), ou null. */
  versionHurdat2: string | null;
  langue: Langue;
}) {
  if (affiche.etat !== "ok") return null;
  const { saison, bilan, source } = affiche;
  return (
    <div className="flex flex-col gap-1">
      <Lien href="/saisons" className="flex min-h-11 items-center self-start text-base font-bold text-accent underline underline-offset-4">
        {SAISONS[langue].resume(saison.annee, saison.enCours, bilan.tempetesNommees, bilan.ouragans)}
      </Lien>
      <p className="text-sm text-muted">{texteSource({ langue, source, versionHurdat2 })}</p>
    </div>
  );
}
