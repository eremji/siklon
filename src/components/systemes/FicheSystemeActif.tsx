import type { ReactNode } from "react";
import { Lien } from "@/components/langue/Lien";
import { LienNhc } from "@/components/LienNhc";
import type { EtatFlux } from "@/lib/nhc/client";
import type { Langue } from "@/lib/langues";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { derniereDonneeGardee, formaterHeureAntilles, libelleHeureAntilles } from "@/lib/nhc/fraicheur";
import { SYSTEMES } from "@/lib/textes/systemes";
import { EchecMiseAJourNhc } from "./EchecMiseAJourNhc";
import { FicheSysteme } from "./FicheSysteme";

/**
 * Fiche d'un système selon l'état du flux NHC : disponible, système disparu, ou flux indisponible.
 * Pour un système présent dans le flux, la fiche reçoit sa `carte` (#206), « Pour vos îles » (US-27),
 * la `chronologie` des alertes (US-09) et le bouton de `partage` avec les îles suivies (US-27).
 */
export function FicheSystemeActif({
  langue,
  flux,
  id,
  chronologie = null,
  carte,
  pourVosIles,
  partage,
}: {
  langue: Langue;
  flux: EtatFlux;
  id: string;
  chronologie?: ReactNode;
  carte?: (systeme: SystemeActif) => ReactNode;
  pourVosIles?: (systeme: SystemeActif, nhcAncien: string | null) => ReactNode;
  partage?: (systeme: SystemeActif, nhcAncien: string | null) => ReactNode;
}) {
  const { fiche, liste, source } = SYSTEMES[langue];
  if (flux.etat === "indisponible") {
    return (
      <>
        <h1 className="text-[40px] leading-none font-extrabold tracking-[-0.04em]">{fiche.titre}</h1>
        <p role="alert" className="rounded-2xl bg-danger-soft p-4 text-base">
          {liste.indisponible} {liste.consultez} <LienNhc />
          .
        </p>
      </>
    );
  }

  const echec = <EchecMiseAJourNhc langue={langue} flux={flux} />;
  const systeme = flux.systemes.find((candidat) => candidat.id === id);
  if (systeme) {
    const nhcAncien = derniereDonneeGardee([flux]);
    return (
      <>
        {echec}
        <FicheSysteme
          langue={langue}
          systeme={systeme}
          nhcAncien={nhcAncien}
          carte={carte?.(systeme)}
          pourVosIles={pourVosIles?.(systeme, nhcAncien)}
          chronologie={chronologie}
          partage={partage?.(systeme, nhcAncien)}
        />
      </>
    );
  }

  return (
    <>
      {echec}
      <h1 className="text-[40px] leading-none font-extrabold tracking-[-0.04em]">{fiche.introuvable}</h1>
      <p className="rounded-2xl bg-surface p-4 text-base">{fiche.plusSuivi}</p>
      <Lien href="/carte" className="flex min-h-11 items-center text-base text-accent underline underline-offset-4">
        {fiche.voirActifs}
      </Lien>
      <p className="text-sm text-muted">
        {source.fluxLu(formaterHeureAntilles(flux.luLe, langue), libelleHeureAntilles(langue))}
      </p>
    </>
  );
}
