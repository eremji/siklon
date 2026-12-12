// Valeurs extrêmes mesurées sur chaque île pendant chaque cyclone (US-19) : seuls comptent les relevés
// pris quand le centre était à moins de RADIUS_WATCH_KM de l'île. Aucune valeur n'est estimée.
import { RADIUS_WATCH_KM } from "../constantes";
import type { TempeteHistorique } from "../db/historique";
import { intervallesDansRayon } from "../hurdat2/passages";
import { ILES } from "../iles";
import type { Observation, ReleveHoraire } from "./parseur";
import { STATIONS_MESURES } from "./stations";

export const GRANDEURS = ["rafale", "vent", "pression"] as const;
export type Grandeur = (typeof GRANDEURS)[number];

export interface MesureIle extends Observation {
  ileSlug: string;
  tempeteId: string;
  grandeur: Grandeur;
  poste: string;
  /** Relevés horaires de cette station pendant la période, sur le nombre d'heures rondes de la période. */
  nbReleves: number;
  nbHeures: number;
}

const HEURE_MS = 3_600_000;

const depasse = (grandeur: Grandeur, a: number, b: number) => (grandeur === "pression" ? a < b : a > b);

/** Parcourt les relevés un par un (fichiers de plusieurs millions de lignes) et ne garde que les extrêmes. */
export function calculateurMesures(tempetes: readonly TempeteHistorique[]) {
  const ileDuPoste = new Map(
    Object.entries(STATIONS_MESURES).flatMap(([slug, stations]) => stations.map((s) => [s.poste, slug] as const)),
  );
  /** Passages en cours à chaque heure ronde, par île. */
  const passagesParHeure = new Map<string, string[]>();
  const nbHeures = new Map<string, number>();
  for (const ile of ILES.filter(({ slug }) => slug in STATIONS_MESURES)) {
    for (const tempete of tempetes) {
      for (const { debut, fin } of intervallesDansRayon(tempete, ile, RADIUS_WATCH_KM)) {
        for (let h = Math.ceil(debut.getTime() / HEURE_MS) * HEURE_MS; h <= fin.getTime(); h += HEURE_MS) {
          const cle = `${ile.slug}|${h}`;
          passagesParHeure.set(cle, [...(passagesParHeure.get(cle) ?? []), tempete.id]);
          const passage = `${ile.slug}|${tempete.id}`;
          nbHeures.set(passage, (nbHeures.get(passage) ?? 0) + 1);
        }
      }
    }
  }

  /** Extrême de chaque station, par passage et par grandeur. */
  const parStation = new Map<string, MesureIle>();

  return {
    ajouter(releve: ReleveHoraire): void {
      const ileSlug = ileDuPoste.get(releve.poste);
      for (const tempeteId of passagesParHeure.get(`${ileSlug}|${releve.horodatage.getTime()}`) ?? []) {
        for (const grandeur of GRANDEURS) {
          const observation = releve[grandeur];
          if (!observation) continue;
          const cle = `${ileSlug}|${tempeteId}|${grandeur}|${releve.poste}`;
          const precedente = parStation.get(cle);
          const retenue =
            precedente && !depasse(grandeur, observation.valeur, precedente.valeur) ? precedente : observation;
          parStation.set(cle, {
            valeur: retenue.valeur,
            horodatage: retenue.horodatage,
            heureExacte: retenue.heureExacte,
            ileSlug: ileSlug!,
            tempeteId,
            grandeur,
            poste: releve.poste,
            nbReleves: (precedente?.nbReleves ?? 0) + 1,
            nbHeures: nbHeures.get(`${ileSlug}|${tempeteId}`)!,
          });
        }
      }
    },

    /** Pour chaque île, cyclone et grandeur : la valeur de la station la plus touchée. */
    resultat(): MesureIle[] {
      const parIle = new Map<string, MesureIle>();
      for (const mesure of parStation.values()) {
        const cle = `${mesure.ileSlug}|${mesure.tempeteId}|${mesure.grandeur}`;
        const actuelle = parIle.get(cle);
        if (!actuelle || depasse(mesure.grandeur, mesure.valeur, actuelle.valeur)) parIle.set(cle, mesure);
      }
      return [...parIle.values()];
    },
  };
}
