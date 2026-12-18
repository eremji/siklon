import type { ReactNode } from "react";
import { CLASSE_TITRE_ECRAN } from "@/components/ecran/TitreEcran";
import type { FichierVigilance } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { formaterHeureAntilles } from "@/lib/nhc/fraicheur";
import { pageVigilance } from "@/lib/vigilance/fichiers";
import { infoNiveau, type Niveau } from "@/lib/vigilance/niveaux";
import type { EtatVigilance } from "@/lib/vigilance/vigilance";
import { ALERTE } from "@/lib/textes/alerte";

// En-tête aux couleurs de la vigilance en cours (DESIGN.md) ; le vert garde la couleur de marque.
export const COULEURS_VIGILANCE: Record<Niveau, string> = {
  vert: "bg-header text-header-foreground",
  jaune: "bg-vig-jaune text-on-vig-clair",
  orange: "bg-vig-orange text-on-vig-clair",
  rouge: "bg-vig-rouge text-on-vig-fonce",
  violet: "bg-vig-violet text-on-vig-fonce",
  gris: "bg-vig-gris text-on-vig-fonce",
};

/** Niveau du titre de l'en-tête : h1 sur la page de l'île, h2 sur l'accueil, sous le logo (US-14). */
export type NiveauTitre = "h1" | "h2";

export function EnTeteIle({ nomIle, className = COULEURS_VIGILANCE.vert, titre: Titre = "h1", children }: {
  nomIle: string;
  className?: string;
  titre?: NiveauTitre;
  children?: ReactNode;
}) {
  return (
    <header className={`flex flex-col gap-2 rounded-3xl p-6 ${className}`}>
      <Titre className={CLASSE_TITRE_ECRAN}>{nomIle}</Titre>
      {children}
    </header>
  );
}

function Source({ fichier, misAJour, langue }: { fichier: FichierVigilance; misAJour?: string; langue: Langue }) {
  const textes = ALERTE[langue].vigilance;
  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm text-muted">
        {misAJour
          ? textes.source(formaterHeureAntilles(misAJour, langue), textes.fuseau)
          : textes.sourceSansHeure}
      </p>
      <a
        href={pageVigilance(fichier)}
        className="flex min-h-11 items-center text-base font-bold text-accent underline underline-offset-2"
      >
        {textes.lien}
      </a>
    </div>
  );
}

export function BandeauVigilance({ nomIle, fichier, etat, langue, titre }: {
  nomIle: string;
  fichier: FichierVigilance;
  etat: EtatVigilance;
  langue: Langue;
  titre?: NiveauTitre;
}) {
  const textes = ALERTE[langue].vigilance;
  if (etat.etat === "indisponible") {
    return (
      <>
        <EnTeteIle nomIle={nomIle} titre={titre}>
          <p className="text-3xl font-bold">{textes.indisponible}</p>
        </EnTeteIle>
        <Source fichier={fichier} langue={langue} />
      </>
    );
  }

  const { libelle, consigne, alerte } = infoNiveau(etat.niveau, langue);
  // Terme d'origine de Météo-France, gardé en français à côté de la traduction (US-10).
  const origine = langue === "fr" ? null : infoNiveau(etat.niveau, "fr");
  return (
    <>
      <EnTeteIle nomIle={nomIle} className={COULEURS_VIGILANCE[etat.niveau]} titre={titre}>
        <p className="text-5xl font-bold">{libelle}</p>
        <p className="text-xl font-bold">{consigne}</p>
        {origine && (
          <p lang="fr" className="text-base">
            ({origine.libelle} · {origine.consigne})
          </p>
        )}
      </EnTeteIle>
      {/* US-11 : Météo-France ne répond plus, le niveau affiché est le dernier lu. */}
      {etat.echecLe && (
        <p role="alert" className="rounded-2xl bg-danger-soft p-4 text-base">
          {textes.echec(formaterHeureAntilles(etat.misAJour, langue), textes.fuseau)}
        </p>
      )}
      {!alerte && <p className="text-base">{textes.aucune(nomIle)}</p>}
      <Source fichier={fichier} misAJour={etat.misAJour} langue={langue} />
    </>
  );
}
