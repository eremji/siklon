import { Lien } from "@/components/langue/Lien";
import { MenaceIle } from "@/components/menace/MenaceIle";
import { AlertesNhc } from "@/components/vigilance/AlertesNhc";
import { BandeauVigilance } from "@/components/vigilance/BandeauVigilance";
import { type Ile, nomIle } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import type { EtatAlertesNhc } from "@/lib/nhc/alertes";
import type { EtatFlux } from "@/lib/nhc/client";
import type { PositionsPrevues } from "@/lib/nhc/positions";
import type { EtatVigilance } from "@/lib/vigilance/vigilance";
import { ILES_TEXTES } from "@/lib/textes/iles";

/** Vigilance Météo-France, ou watches/warnings NHC pour une île qui n'en a pas (US-06b). */
export type VigilanceIle = { source: "meteo-france"; etat: EtatVigilance } | { source: "nhc"; etat: EtatAlertesNhc };

/**
 * US-14 : l'essentiel d'une île suivie, en haut de l'accueil et avant la carte : niveau de
 * vigilance puis passage au plus près dit en mots (US-25), chacun avec sa source et son heure de mise à jour.
 */
export function ResumeIle({
  ile,
  vigilance,
  flux,
  positions,
  maintenant,
  langue,
}: {
  ile: Ile;
  vigilance: VigilanceIle;
  flux: EtatFlux;
  positions: Record<string, PositionsPrevues>;
  maintenant: Date;
  langue: Langue;
}) {
  const nom = nomIle(ile, langue);
  return (
    <section aria-label={nom} className="flex flex-col gap-3">
      {vigilance.source === "nhc" ? (
        <AlertesNhc nomIle={nom} etat={vigilance.etat} langue={langue} titre="h2" />
      ) : (
        ile.alerte.source === "meteo-france" && (
          <BandeauVigilance
            nomIle={nom}
            fichier={ile.alerte.fichier}
            etat={vigilance.etat}
            langue={langue}
            titre="h2"
          />
        )
      )}
      <MenaceIle ile={ile} flux={flux} positions={positions} maintenant={maintenant} langue={langue} />
      <Lien
        href={`/iles/${ile.slug}`}
        className="flex min-h-11 items-center text-base font-bold text-accent underline underline-offset-4"
      >
        {ILES_TEXTES[langue].ile.voirPage(nom)}
      </Lien>
    </section>
  );
}
