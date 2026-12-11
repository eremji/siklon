// Bilan d'une saison (US-18) : trois compteurs comparés à la moyenne NOAA, écrits en toutes lettres
// (US-15), puis la liste des systèmes nommés, chacun menant à sa fiche, et la source avec l'heure du NHC.
import { Lien } from "@/components/langue/Lien";
import { MOYENNE_OURAGANS, MOYENNE_OURAGANS_MAJEURS, MOYENNE_TEMPETES_NOMMEES } from "@/lib/constantes";
import { formaterVent, libelleCategorie, nomTempete } from "@/lib/historique/formatage";
import { nomIle, trouverIle } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import type { SystemeBilan } from "@/lib/saisons/bilan";
import type { BilanAffiche } from "@/lib/saisons/bilans";
import { SAISONS } from "@/lib/textes/saisons";
import { CarteSaison } from "./CarteSaison";
import { SourceSaison } from "./SourceSaison";

interface Props {
  langue: Langue;
  affiche: BilanAffiche;
  /** Version du fichier HURDAT2 importé (AAAA-MM-JJ), ou null. */
  versionHurdat2: string | null;
  /** Identifiants NHC (« al092026 ») des systèmes actifs en ce moment. */
  actifs: ReadonlySet<string>;
}

export function BilanSaison({ langue, affiche, versionHurdat2, actifs }: Props) {
  const textes = SAISONS[langue];
  const { annee, enCours } = affiche.saison;
  // Identifiant fixe plutôt que useId : Next.js garde la page précédente dans le DOM.
  const idTitre = `saison-${annee}`;
  return (
    <section aria-labelledby={idTitre} className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id={idTitre} className="text-[22px] font-bold tracking-[-0.02em]">
          {textes.bilan.titre(annee)}
        </h2>
        <span className="rounded-full border border-soft px-3 py-1 text-sm text-muted">
          {enCours ? textes.bilan.enCours : textes.bilan.terminee}
        </span>
      </div>
      {affiche.etat === "indisponible" ? (
        <p role="alert" className="rounded-2xl bg-surface p-4 text-base">
          {textes.bilan.indisponible(annee)}
        </p>
      ) : (
        <Contenu langue={langue} affiche={affiche} versionHurdat2={versionHurdat2} actifs={actifs} />
      )}
    </section>
  );
}

function Contenu({ langue, affiche, versionHurdat2, actifs }: Props & { affiche: Extract<BilanAffiche, { etat: "ok" }> }) {
  const textes = SAISONS[langue];
  const { bilan, source } = affiche;
  const compteurs: [number, (n: number) => string, number][] = [
    [bilan.tempetesNommees, textes.bilan.compteurs.tempetesNommees, MOYENNE_TEMPETES_NOMMEES],
    [bilan.ouragans, textes.bilan.compteurs.ouragans, MOYENNE_OURAGANS],
    [bilan.ouragansMajeurs, textes.bilan.compteurs.ouragansMajeurs, MOYENNE_OURAGANS_MAJEURS],
  ];
  return (
    <>
      {source.type === "provisoire" && (
        <p className="rounded-2xl bg-surface p-4 text-base">
          <strong>{textes.bilan.provisoire}</strong> · {textes.bilan.explicationProvisoire}
        </p>
      )}
      <ul aria-label={textes.bilan.compteursNom(bilan.annee)} className="flex flex-col divide-y divide-soft">
        {compteurs.map(([valeur, libelle, moyenne]) => (
          <li key={libelle(2)} className="flex items-center gap-4 py-3">
            <span className="w-16 shrink-0 font-titre text-5xl leading-[0.95] font-extrabold tracking-[-0.03em] tabular-nums">
              {valeur}
            </span>
            <span className="flex flex-col">
              <span className="text-base font-bold">{libelle(valeur)}</span>
              <span className="text-sm text-muted">{textes.bilan.comparaison(valeur, moyenne)}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">{textes.bilan.noteMajeurs}</p>
      <CarteSaison langue={langue} annee={bilan.annee} systemes={bilan.systemes} />
      <h3 className="text-lg font-bold">{textes.liste.titre(bilan.annee)}</h3>
      {bilan.systemes.length === 0 ? (
        <p className="text-base">{textes.liste.aucun}</p>
      ) : (
        <ul aria-label={textes.liste.titre(bilan.annee)} className="flex flex-col divide-y divide-soft border-y border-soft">
          {bilan.systemes.map((systeme) => (
            <li key={systeme.id}>
              <LigneSysteme langue={langue} systeme={systeme} actif={actifs.has(systeme.id.toLowerCase())} />
            </li>
          ))}
        </ul>
      )}
      <SourceSaison langue={langue} source={source} versionHurdat2={versionHurdat2} />
    </>
  );
}

function LigneSysteme({ langue, systeme, actif }: { langue: Langue; systeme: SystemeBilan; actif: boolean }) {
  const textes = SAISONS[langue].liste;
  const iles = systeme.iles.flatMap((slug) => {
    const ile = trouverIle(slug);
    return ile ? [nomIle(ile, langue)] : [];
  });
  return (
    <Lien
      href={actif ? `/systemes/${systeme.id.toLowerCase()}` : `/historique/${systeme.id}`}
      className="flex min-h-11 flex-col gap-1 py-3"
    >
      <span className="flex items-center gap-2">
        <span className="text-base font-bold text-accent underline underline-offset-4">
          {nomTempete(systeme.nom, systeme.id, langue)}
        </span>
        {actif && (
          <span className="rounded-full bg-accent px-2 text-sm font-bold text-on-accent">{textes.actif}</span>
        )}
      </span>
      <span className="text-base">
        {textes.periode(systeme.debut, systeme.fin)} · {libelleCategorie(systeme.categorie, langue)} ·{" "}
        {formaterVent(systeme.ventMaxKt, langue)}
      </span>
      {iles.length > 0 && <span className="text-sm text-muted">{textes.iles(iles)}</span>}
    </Lien>
  );
}
