// Accès aux arrêtés de catastrophe naturelle en base (US-20). Requêtes paramétrées uniquement.
// Les dates restent des chaînes AAAA-MM-JJ (to_char) : converties en Date, elles changeraient de jour selon le fuseau.
import type { ArreteCatnat } from "../catnat/parseur";
import type { PeriodeLocale } from "../catnat/rapprochement";
import { millesimeFichier } from "../catnat/parseur";
import type { Executeur } from "./historique";

export interface ImportCatnat {
  fichier: string;
  arretes: ArreteCatnat[];
}

export interface ArretesLus {
  fichier: string;
  /** Date du fichier GASPAR, AAAA-MM-JJ. */
  millesime: string;
  /** Îles dont au moins une commune figure dans le fichier. */
  iles: string[];
  /** Début du plus ancien événement gardé, ou null si le fichier n'en a aucun. */
  premierEvenement: string | null;
  importeLe: Date;
  arretes: ArreteCatnat[];
}

const jour = (colonne: string, alias: string) => `to_char(${colonne}, 'YYYY-MM-DD') as "${alias}"`;

/**
 * Arrêtés d'une île dont l'événement a au moins un jour en commun avec la période, par date de publication au
 * Journal officiel ; null si aucun import n'a encore eu lieu.
 */
export async function lireArretesPassage(
  db: Executeur,
  ileSlug: string,
  periode: PeriodeLocale,
): Promise<ArretesLus | null> {
  // Jointure externe : un import sans arrêté pour ce passage donne une ligne aux colonnes d'arrêté nulles.
  const { rows } = await db.query(
    `select i.fichier, ${jour("i.millesime", "millesime")}, i.iles, ${jour("i.premier_evenement", "premierEvenement")},
            i.importe_le as "importeLe",
            a.id_gaspar as "idGaspar", a.code_commune as "codeCommune", a.commune, a.ile_slug as "ileSlug", a.type,
            ${jour("a.date_debut", "dateDebut")}, ${jour("a.date_fin", "dateFin")},
            ${jour("a.date_signature", "dateSignature")}, ${jour("a.date_publication_jo", "datePublicationJo")}
       from (select * from public.catnat_imports order by id desc limit 1) i
       left join public.catnat_arretes a
         on a.ile_slug = $1 and a.date_debut <= $3::date and a.date_fin >= $2::date
      order by a.date_publication_jo, a.id_gaspar, a.type, a.commune, a.date_debut`,
    [ileSlug, periode.debut, periode.fin],
  );
  const lignes = rows as (Omit<ArretesLus, "arretes"> & (ArreteCatnat | { idGaspar: null }))[];
  if (lignes.length === 0) return null;
  const { fichier, millesime, iles, premierEvenement, importeLe } = lignes[0];
  const arretes = lignes.flatMap((l) => {
    if (l.idGaspar === null) return [];
    const { idGaspar, codeCommune, commune, ileSlug: ile, type, dateDebut, dateFin, dateSignature, datePublicationJo } = l;
    return [{ idGaspar, codeCommune, commune, ileSlug: ile, type, dateDebut, dateFin, dateSignature, datePublicationJo }];
  });
  return { fichier, millesime, iles, premierEvenement, importeLe, arretes };
}

/**
 * Remplace tous les arrêtés en une transaction : en cas d'erreur, les anciens restent en place.
 * Demande une connexion unique (client `pg` ou PGlite), pas un pool.
 */
export async function remplacerArretes(db: Executeur, { fichier, arretes }: ImportCatnat): Promise<void> {
  const millesime = millesimeFichier(fichier);
  if (millesime === null) throw new Error(`Nom de fichier inattendu : ${fichier} (attendu catnat_gaspar_AAAA-MM-JJ.csv).`);
  const iles = [...new Set(arretes.map((a) => a.ileSlug))].sort();
  const premierEvenement = arretes.reduce<string | null>(
    (premier, a) => (premier === null || a.dateDebut < premier ? a.dateDebut : premier),
    null,
  );
  const colonne = <K extends keyof ArreteCatnat>(cle: K) => arretes.map((a) => a[cle]);

  await db.query("begin");
  try {
    await db.query("delete from public.catnat_arretes");
    await db.query(
      `insert into public.catnat_arretes
         (id_gaspar, code_commune, commune, ile_slug, type, date_debut, date_fin, date_signature, date_publication_jo)
       select * from unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::date[], $7::date[],
                            $8::date[], $9::date[])`,
      [
        colonne("idGaspar"),
        colonne("codeCommune"),
        colonne("commune"),
        colonne("ileSlug"),
        colonne("type"),
        colonne("dateDebut"),
        colonne("dateFin"),
        colonne("dateSignature"),
        colonne("datePublicationJo"),
      ],
    );
    await db.query(
      `insert into public.catnat_imports (fichier, millesime, iles, premier_evenement, nb_arretes)
       values ($1, $2, $3, $4, $5)`,
      [fichier, millesime, iles, premierEvenement, arretes.length],
    );
    await db.query("commit");
  } catch (erreur) {
    await db.query("rollback");
    throw erreur;
  }
}
