import type { ReactNode } from "react";
import { AlerteObsolescence } from "@/components/systemes/AlerteObsolescence";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { type Ile, nomIle, nomVille } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { type Etape, chronologiePassage, etapesPassage } from "@/lib/menace/chronologie";
import { directionEnMots, distanceEnMots, distanceMaxEnMots, heureExacte, momentEnMots } from "@/lib/menace/enMots";
import { formaterDistance, formaterHeureAvis } from "@/lib/menace/formatage";
import type { PositionsPrevues } from "@/lib/nhc/positions";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { PASSAGE } from "@/lib/textes/passage";

const majuscule = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);

/**
 * US-25 (#198) : quand le système passera au plus près de l'île, dit en mots relatifs à l'heure locale
 * (« cette nuit », « demain matin »), avec les distances arrondies à 50 km. L'heure et la distance
 * exactes restent sur une petite ligne. Estimation Siklon, avec l'incertitude et l'avis NHC d'origine.
 * Sur la page de l'île, chaque système menaçant a son bloc, sous un en-tête qui le présente.
 */
export function PassageEnMots({ ile, systeme, prevision, maintenant, langue, titre: Titre = "h2", enTete }: {
  ile: Ile;
  systeme: Pick<SystemeActif, "id" | "nom">;
  prevision: PositionsPrevues;
  maintenant: Date;
  langue: Langue;
  // Niveau du titre selon la page : h3 sous le titre « Menaces » de la page de l'île.
  titre?: "h2" | "h3";
  enTete?: ReactNode;
}) {
  const point = ile.pointReference;
  const chronologie = chronologiePassage(prevision.positions, point);
  if (!chronologie) return null;
  const textes = PASSAGE[langue];
  const { plusPres } = chronologie;
  const ville = nomVille(ile, langue);
  const moment = (heure: string) => momentEnMots(heure, maintenant, ile.fuseau, langue);
  const etapes = etapesPassage(chronologie, prevision.positions, point, maintenant);
  const titre =
    maintenant.getTime() < Date.parse(plusPres.heure)
      ? textes.passera(
          systeme.nom,
          moment(plusPres.heure),
          distanceEnMots(plusPres.distanceKm, langue),
          directionEnMots(plusPres.direction, langue),
          ville,
        )
      : textes.seloigne(systeme.nom, ville);

  const libelle = (etape: Etape): [string, string] => {
    switch (etape.type) {
      case "approche":
        return [moment(etape.heure), textes.approche(systeme.nom, RADIUS_WATCH_KM)];
      case "maintenant":
        return [textes.maintenant, textes.estA(systeme.nom, distanceMaxEnMots(etape.distanceKm, langue))];
      case "plusPres":
        return [
          moment(etape.heure),
          textes.plusPres(distanceEnMots(etape.distanceKm, langue), directionEnMots(etape.direction, langue)),
        ];
      case "eloignement":
        return [moment(etape.heure), textes.eloignement(RADIUS_WATCH_KM)];
      case "eloigne":
        return [textes.maintenant, textes.eloigne(systeme.nom, RADIUS_WATCH_KM)];
    }
  };

  // Île et système : deux îles menacées par le même système affichent chacune leur bloc (#231).
  const idTitre = `titre-passage-${ile.slug}-${systeme.id}`;
  return (
    <section aria-labelledby={idTitre} className="flex flex-col gap-3 rounded-3xl bg-surface p-6">
      {enTete}
      <p className="text-sm font-bold text-accent">{textes.estimation(nomIle(ile, langue))}</p>
      <Titre id={idTitre} className="text-2xl font-bold">
        {titre}
      </Titre>
      {/* Avant la chronologie : des moments calculés sur un avis périmé ne doivent pas être lus comme à jour (#71). */}
      <AlerteObsolescence emisLe={prevision.avis.emisLe} />
      <ol aria-label={textes.chronologie(systeme.nom)} className="flex flex-col gap-3">
        {etapes.map((etape) => {
          const [quand, quoi] = libelle(etape);
          const enCours = etape.type === "maintenant" || etape.type === "eloigne";
          return (
            <li
              key={etape.type}
              aria-current={enCours ? "step" : undefined}
              className="flex flex-col border-l-4 border-muted pl-3 aria-[current=step]:border-foreground"
            >
              <b className="font-titre text-lg">{majuscule(quand)}</b>
              <span className="text-base">{quoi}</span>
            </li>
          );
        })}
      </ol>
      <p className="text-sm">
        {textes.exacte(heureExacte(plusPres.heure, ile.fuseau, langue), formaterDistance(plusPres.distanceKm, langue), ville)}
      </p>
      <p className="text-sm text-muted">
        {textes.incertitude} {textes.avis(prevision.avis.numero, formaterHeureAvis(prevision.avis.emisLe, ile.fuseau, langue))}
      </p>
    </section>
  );
}
