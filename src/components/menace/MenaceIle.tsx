import { LienNhc } from "@/components/LienNhc";
import { EchecMiseAJourNhc } from "@/components/systemes/EchecMiseAJourNhc";
import { Pastille } from "@/components/systemes/Pastille";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { type Ile, nomIle, nomVille } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import type { EtatFlux } from "@/lib/nhc/client";
import { formaterHeureAntilles, libelleHeureAntilles } from "@/lib/nhc/fraicheur";
import { evaluerMenaces } from "@/lib/nhc/menace";
import { ECHEANCE_MAX_H, type PositionsPrevues } from "@/lib/nhc/positions";
import { type SystemeActif, descriptionSysteme } from "@/lib/nhc/systemes";
import { ILES_TEXTES } from "@/lib/textes/iles";
import { PassageEnMots } from "./PassageEnMots";

const JOURS_PREVUS = ECHEANCE_MAX_H / 24;

/** US-25 (#198) : chaque système menaçant garde sa carte, qui dit en mots quand il passera au plus près. */
function CarteMenace({ ile, systeme, prevision, maintenant, langue }: {
  ile: Ile;
  systeme: SystemeActif;
  prevision: PositionsPrevues;
  maintenant: Date;
  langue: Langue;
}) {
  return (
    <li>
      <PassageEnMots
        ile={ile}
        systeme={systeme}
        prevision={prevision}
        maintenant={maintenant}
        langue={langue}
        titre="h3"
        enTete={
          <div className="flex items-center gap-3">
            <Pastille systeme={systeme} />
            <div className="flex flex-col">
              <span className="text-lg font-bold">{systeme.nom}</span>
              <span className="text-sm text-muted">{descriptionSysteme(systeme, langue)}</span>
            </div>
          </div>
        }
      />
    </li>
  );
}

function Incompletude({
  sansPrevision,
  rejetes,
  langue,
}: {
  sansPrevision: SystemeActif[];
  rejetes: number;
  langue: Langue;
}) {
  if (sansPrevision.length === 0 && rejetes === 0) return null;
  const textes = ILES_TEXTES[langue].menace;
  const noms = new Intl.ListFormat(langue, { type: "conjunction" }).format(sansPrevision.map(({ nom }) => nom));
  return (
    <div role="alert" className="flex flex-col gap-1 rounded-2xl bg-soft p-4 text-base">
      {sansPrevision.length > 0 && <p>{textes.sansPrevision(noms, sansPrevision.length)}</p>}
      {rejetes > 0 && <p>{textes.illisibles(rejetes)}</p>}
      <p>
        {textes.consultez} <LienNhc />.
      </p>
    </div>
  );
}

/** US-11 : la lecture des positions prévues de ces systèmes a échoué, leur estimation repose sur les dernières connues. */
function PositionsAnciennes({
  systemes,
  positions,
  langue,
}: {
  systemes: SystemeActif[];
  positions: Record<string, PositionsPrevues>;
  langue: Langue;
}) {
  const anciens = systemes.filter((systeme) => positions[systeme.id]?.echecLe);
  if (anciens.length === 0) return null;
  const noms = new Intl.ListFormat(langue, { type: "conjunction" }).format(anciens.map(({ nom }) => nom));
  return (
    <p role="alert" className="rounded-2xl bg-danger-soft p-4 text-base">
      {ILES_TEXTES[langue].menace.positionsAnciennes(noms, anciens.length)}
    </p>
  );
}

export function MenaceIle({
  ile,
  flux,
  positions,
  maintenant,
  langue,
}: {
  ile: Ile;
  flux: EtatFlux;
  // Positions prévues disponibles, par identifiant de système.
  positions: Record<string, PositionsPrevues>;
  // Heure du serveur à la requête : les moments du passage sont dits par rapport à elle (US-25).
  maintenant: Date;
  langue: Langue;
}) {
  const textes = ILES_TEXTES[langue].menace;
  if (flux.etat === "indisponible") {
    return (
      <p role="alert" className="rounded-2xl bg-danger-soft p-4 text-base">
        {textes.indisponible} {textes.consultez} <LienNhc />.
      </p>
    );
  }

  const { menaces, sansPrevision } = evaluerMenaces(ile, flux.systemes, positions);
  const complet = sansPrevision.length === 0 && flux.rejetes === 0;
  const nom = nomIle(ile, langue);
  return (
    <div className="flex flex-col gap-3">
      <EchecMiseAJourNhc langue={langue} flux={flux} />
      <PositionsAnciennes systemes={flux.systemes} positions={positions} langue={langue} />
      <p className="text-base">{textes.rayon(RADIUS_WATCH_KM, nomVille(ile, langue), JOURS_PREVUS)}</p>
      <Incompletude sansPrevision={sansPrevision} rejetes={flux.rejetes} langue={langue} />
      {menaces.length > 0 ? (
        <ul aria-label={textes.liste(nom)} className="flex flex-col gap-3">
          {menaces.map(({ systeme }) => (
            <CarteMenace
              key={systeme.id}
              ile={ile}
              systeme={systeme}
              prevision={positions[systeme.id]!}
              maintenant={maintenant}
              langue={langue}
            />
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl bg-surface p-4 text-base font-bold">
          {complet ? textes.aucune(nom) : textes.aucuneDisponible(nom)}
        </p>
      )}
      <p className="text-sm text-muted">
        {textes.source}
        <LienNhc />
        {textes.sourceFin}
        {/* Sans menace, aucun avis n'est cité : c'est l'heure de lecture du flux qui date la réponse (US-12). */}
        {menaces.length === 0 &&
          ` ${textes.fluxLu(formaterHeureAntilles(flux.luLe, langue), libelleHeureAntilles(langue))}`}
      </p>
    </div>
  );
}
