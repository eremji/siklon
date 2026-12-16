// Source d'un bilan ou d'une fiche de saison (US-18, US-12) : la base HURDAT2 et sa version, ou les
// « best tracks » provisoires et l'heure de leur dernière mise à jour par le NHC.
import { formaterDate, formaterDateHeureUtc } from "@/lib/historique/formatage";
import type { Langue } from "@/lib/langues";
import { SAISONS } from "@/lib/textes/saisons";

const URL_HURDAT2 = "https://www.nhc.noaa.gov/data/#hurdat";
const URL_BEST_TRACKS = "https://ftp.nhc.noaa.gov/atcf/btk/";

interface Props {
  langue: Langue;
  source: { type: "hurdat2" } | { type: "provisoire"; misAJourLe: string | null };
  /** Version du fichier HURDAT2 importé (AAAA-MM-JJ), ou null. */
  versionHurdat2?: string | null;
}

/** La phrase de source : version de HURDAT2, ou heure de la dernière mise à jour des best tracks (UTC). */
export function texteSource({ langue, source, versionHurdat2 = null }: Props) {
  const textes = SAISONS[langue].source;
  return source.type === "hurdat2"
    ? textes.hurdat2(versionHurdat2 ? formaterDate(new Date(`${versionHurdat2}T00:00:00Z`), "UTC", langue) : null)
    : textes.provisoire(source.misAJourLe ? formaterDateHeureUtc(new Date(source.misAJourLe), langue) : null);
}

export function SourceSaison({ langue, source, versionHurdat2 = null }: Props) {
  const textes = SAISONS[langue].source;
  return (
    <footer className="flex flex-col gap-1 text-sm text-muted">
      <p>{texteSource({ langue, source, versionHurdat2 })}</p>
      <a
        href={source.type === "hurdat2" ? URL_HURDAT2 : URL_BEST_TRACKS}
        className="inline-flex min-h-11 items-center self-start text-accent underline underline-offset-4"
      >
        {source.type === "hurdat2" ? textes.lienHurdat2 : textes.lienProvisoire}
      </a>
    </footer>
  );
}
