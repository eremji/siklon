import type { ReactNode } from "react";
import type { Langue } from "@/lib/langues";
import { formaterHeureAntilles, libelleHeureAntilles } from "@/lib/nhc/fraicheur";
import { type SystemeActif, descriptionSysteme } from "@/lib/nhc/systemes";
import { SYSTEMES } from "@/lib/textes/systemes";
import { directionDeplacement, formaterPosition, ktVersKmh, ktVersMph, mphVersKmh } from "@/lib/unites";
import { PartageSysteme } from "@/components/partage/PartageSysteme";
import { AlerteObsolescence } from "./AlerteObsolescence";

const URL_NHC = "https://www.nhc.noaa.gov/";

// Une ligne de chiffre (prototype G) : libellé à gauche, valeur en gras à droite, filet --soft dessous.
function Chiffre({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-2">
      <dt className="text-base text-muted">{libelle}</dt>
      <dd className="ml-auto flex items-center gap-2 text-right font-bold tabular-nums">{children}</dd>
    </div>
  );
}

// Flèche du déplacement, tournée vers sa direction (0° = vers le nord) ; le texte dit la même chose.
function Fleche({ directionDeg }: { directionDeg: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 shrink-0">
      <circle cx="12" cy="12" r="10.5" fill="none" strokeWidth="1.5" className="stroke-muted" />
      <g data-fleche transform={`rotate(${directionDeg} 12 12)`}>
        <path d="M12 3.8 16.1 12h-2.6v7.2h-2.9V12H7.9Z" className="fill-foreground" />
      </g>
    </svg>
  );
}

const MINUTE_MS = 60_000;

function Origine({ libelle, children }: { libelle: string; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <dt className="text-sm text-muted">{libelle}</dt>
      <dd className="text-base">{children}</dd>
    </div>
  );
}

function deplacementMetrique({ deplacement }: SystemeActif, langue: Langue): string {
  const { fiche } = SYSTEMES[langue];
  if (!deplacement) return fiche.nonCommuniqueNhc;
  if (deplacement.vitesseMph === 0) return fiche.stationnaire;
  const direction = directionDeplacement(deplacement.directionDeg, langue);
  return fiche.vitesse(`${direction.charAt(0).toUpperCase()}${direction.slice(1)}`, mphVersKmh(deplacement.vitesseMph));
}

function deplacementOrigine({ deplacement }: SystemeActif, langue: Langue): string {
  const { fiche } = SYSTEMES[langue];
  if (!deplacement) return fiche.nonCommunique;
  if (deplacement.vitesseMph === 0) return "0 mph";
  return fiche.vitesseOrigine(deplacement.directionDeg, deplacement.vitesseMph);
}

/**
 * Fiche d'un système actif (US-02), en mise en page G (#206) : nom et catégorie, heure et ancienneté de
 * l'avis NHC, carte, quatre chiffres, « Pour vos îles » (US-27), chronologie des alertes (US-09), valeurs
 * d'origine du NHC, puis « Avis complet (NHC) » et « Partager ».
 */
export function FicheSysteme({
  langue,
  systeme,
  nhcAncien = null,
  maintenant = new Date(),
  carte,
  pourVosIles,
  chronologie,
  partage,
}: {
  langue: Langue;
  systeme: SystemeActif;
  /** Heure de la dernière lecture NHC réussie quand la mise à jour a échoué (US-11) : dite au partage. */
  nhcAncien?: string | null;
  /** Heure de l'affichage, d'où se mesure l'ancienneté de l'avis. */
  maintenant?: Date;
  /** Carte du système, sa trajectoire et son cône (#206). */
  carte?: ReactNode;
  /** US-27 : « Pour vos îles ». */
  pourVosIles?: ReactNode;
  /** US-09 : chronologie des alertes de ce système. */
  chronologie?: ReactNode;
  /** Bouton de partage, avec les îles suivies (US-27) ; à défaut, le partage du système seul. */
  partage?: ReactNode;
}) {
  const { avis } = systeme;
  const { fiche, source } = SYSTEMES[langue];
  const minutes = Math.max(0, Math.floor((maintenant.getTime() - new Date(avis.emisLe).getTime()) / MINUTE_MS));
  const { deplacement } = systeme;
  return (
    <>
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
          <h1 className="text-[40px] leading-none font-extrabold tracking-[-0.04em]">{systeme.nom}</h1>
          <p className="text-base font-bold">{descriptionSysteme(systeme, langue)}</p>
        </div>
        <p className="flex items-center gap-1.5 text-sm text-muted tabular-nums">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-[15px] shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          {fiche.avisNhc(avis.numero, formaterHeureAntilles(avis.emisLe, langue), fiche.anciennete(minutes))}
        </p>
      </header>
      <AlerteObsolescence emisLe={avis.emisLe} />

      {carte}

      <section aria-labelledby="titre-mesures">
        <h2 id="titre-mesures" className="sr-only">
          {fiche.mesures}
        </h2>
        <dl className="flex flex-col divide-y divide-soft border-y border-soft">
          <Chiffre libelle={fiche.vent}>{ktVersKmh(systeme.ventKt)} km/h</Chiffre>
          <Chiffre libelle={fiche.pression}>{systeme.pressionHpa} hPa</Chiffre>
          <Chiffre libelle={fiche.deplacement}>
            {deplacement && deplacement.vitesseMph > 0 && <Fleche directionDeg={deplacement.directionDeg} />}
            {deplacementMetrique(systeme, langue)}
          </Chiffre>
          <Chiffre libelle={fiche.position}>{formaterPosition(systeme.latitude, systeme.longitude, langue)}</Chiffre>
        </dl>
      </section>

      {pourVosIles}
      {chronologie}

      <details className="group border-y border-soft">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-base font-bold text-accent">
          {fiche.origine}
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5 shrink-0 group-open:rotate-180 motion-safe:transition-transform"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </summary>
        <dl className="flex flex-col gap-2 pb-4">
          <Origine libelle={fiche.vent}>{fiche.noeuds(systeme.ventKt, ktVersMph(systeme.ventKt))}</Origine>
          <Origine libelle={fiche.pression}>{systeme.pressionHpa} mb</Origine>
          <Origine libelle={fiche.deplacement}>{deplacementOrigine(systeme, langue)}</Origine>
        </dl>
        <p className="pb-4 text-sm text-muted">{fiche.conversion}</p>
      </details>

      <div className="flex items-center gap-3">
        <a
          href={avis.url ?? URL_NHC}
          // Le nom commence par le texte visible (WCAG 2.5.3) puis dit quel avis, et dans quelle langue.
          aria-label={`${fiche.avisComplet}${fiche.avisCompletDetail(avis.url ? avis.numero : null)}`}
          className="flex min-h-13 flex-1 items-center justify-center gap-2 rounded-full bg-foreground px-5 text-base font-bold text-background"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-[18px] shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 4h6v6M20 4l-9 9" />
            <path d="M18 14v6H4V6h6" />
          </svg>
          {fiche.avisComplet}
        </a>
        {partage ?? <PartageSysteme systeme={systeme} nhcAncien={nhcAncien} forme="rond" />}
      </div>

      <p className="text-sm text-muted">
        {source.avis(avis.numero, formaterHeureAntilles(avis.emisLe, langue), libelleHeureAntilles(langue))}
      </p>
    </>
  );
}
