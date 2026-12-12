// Accès aux mesures des îles en base (US-19). Requêtes paramétrées uniquement.
import type { MesureIle } from "../mesures/maxima";
import type { Executeur } from "./historique";

export interface ImportMesures {
  fichiers: string[];
  premiereAnnee: number;
  derniereAnnee: number;
  mesures: MesureIle[];
}

export interface MesuresLues {
  premiereAnnee: number;
  derniereAnnee: number;
  importeLe: Date;
  mesures: MesureIle[];
}

/** Mesures d'une île pendant un cyclone, ou null si aucun import n'a encore eu lieu. */
export async function lireMesures(db: Executeur, ileSlug: string, tempeteId: string): Promise<MesuresLues | null> {
  // Jointure externe : un import sans mesure pour ce passage donne une ligne aux colonnes de mesure nulles.
  const { rows } = await db.query(
    `select i.premiere_annee as "premiereAnnee", i.derniere_annee as "derniereAnnee", i.importe_le as "importeLe",
            m.ile_slug as "ileSlug", m.tempete_id as "tempeteId", m.grandeur, m.valeur, m.poste, m.horodatage,
            m.heure_exacte as "heureExacte", m.nb_releves as "nbReleves", m.nb_heures as "nbHeures"
       from (select * from public.mesures_imports order by id desc limit 1) i
       left join public.mesures_iles m on m.ile_slug = $1 and m.tempete_id = $2`,
    [ileSlug, tempeteId],
  );
  const lignes = rows as (Omit<MesuresLues, "mesures"> & (MesureIle | { grandeur: null }))[];
  if (lignes.length === 0) return null;
  const { premiereAnnee, derniereAnnee, importeLe } = lignes[0];
  const mesures = lignes.flatMap((l) => {
    if (l.grandeur === null) return [];
    const { ileSlug: ile, tempeteId: tempete, grandeur, valeur, poste, horodatage, heureExacte, nbReleves, nbHeures } = l;
    return [{ ileSlug: ile, tempeteId: tempete, grandeur, valeur, poste, horodatage, heureExacte, nbReleves, nbHeures }];
  });
  return { premiereAnnee, derniereAnnee, importeLe, mesures };
}

/**
 * Remplace toutes les mesures en une transaction : en cas d'erreur, les anciennes restent en place.
 * Demande une connexion unique (client `pg` ou PGlite), pas un pool.
 */
export async function remplacerMesures(db: Executeur, donnees: ImportMesures): Promise<void> {
  const { mesures } = donnees;
  await db.query("begin");
  try {
    await db.query("delete from public.mesures_iles");
    await db.query(
      `insert into public.mesures_iles
         (ile_slug, tempete_id, grandeur, valeur, poste, horodatage, heure_exacte, nb_releves, nb_heures)
       select * from unnest($1::text[], $2::text[], $3::text[], $4::real[], $5::text[], $6::timestamptz[],
                            $7::boolean[], $8::integer[], $9::integer[])`,
      [
        mesures.map((m) => m.ileSlug),
        mesures.map((m) => m.tempeteId),
        mesures.map((m) => m.grandeur),
        mesures.map((m) => m.valeur),
        mesures.map((m) => m.poste),
        mesures.map((m) => m.horodatage.toISOString()),
        mesures.map((m) => m.heureExacte),
        mesures.map((m) => m.nbReleves),
        mesures.map((m) => m.nbHeures),
      ],
    );
    await db.query(
      "insert into public.mesures_imports (fichiers, premiere_annee, derniere_annee, nb_mesures) values ($1, $2, $3, $4)",
      [donnees.fichiers, donnees.premiereAnnee, donnees.derniereAnnee, mesures.length],
    );
    await db.query("commit");
  } catch (erreur) {
    await db.query("rollback");
    throw erreur;
  }
}
