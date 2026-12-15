// US-29 (#202), livraison 3 : événements des systèmes pour chaque île menacée, table
// public.evenements_systemes. Un changement de catégorie annoncé par un avis du NHC, ou une estimation
// Siklon : le système entre dans le rayon de surveillance de l'île (RADIUS_WATCH_KM) ou en sort.
// Écrit par la vérification des alertes (rôle siklon_comptes) ; jamais modifié ni effacé.
import type { Executeur } from "./historique";

export interface EvenementSysteme {
  ile: string;
  /** Identifiant NHC du système (al052027). */
  systemeId: string;
  /** Nom du système dans cet avis (Kyle). */
  nom: string;
  /** categorie : annoncé par le NHC ; entree-rayon, sortie-rayon : estimation Siklon. */
  sorte: "categorie" | "entree-rayon" | "sortie-rayon";
  /** Stade d'après l'avis : classification NHC (TD, TS…), HU1 à HU5 pour un ouragan. */
  stade: string;
  /** Numéro de l'avis NHC qui porte le changement, ou d'où vient l'estimation. */
  avisNumero: string;
  /** ISO 8601 : heure d'émission de cet avis. */
  heure: string;
}

const COLONNES = `select ile, systeme_id as "systemeId", nom, sorte, stade, avis_numero as "avisNumero", heure
  from public.evenements_systemes`;

type Ligne = Omit<EvenementSysteme, "heure"> & { heure: Date };

function evenements(rows: unknown[]): EvenementSysteme[] {
  return (rows as Ligne[]).map((ligne) => ({ ...ligne, heure: ligne.heure.toISOString() }));
}

/** Enregistre les événements ; un événement déjà enregistré (même île, système, sorte et avis) est ignoré. */
export async function ajouterEvenements(db: Executeur, liste: EvenementSysteme[]): Promise<void> {
  for (const { ile, systemeId, nom, sorte, stade, avisNumero, heure } of liste) {
    await db.query(
      `insert into public.evenements_systemes (ile, systeme_id, nom, sorte, stade, avis_numero, heure)
       values ($1, $2, $3, $4, $5, $6, $7) on conflict do nothing`,
      [ile, systemeId, nom, sorte, stade, avisNumero, heure],
    );
  }
}

/** Le dernier événement enregistré de chaque système pour l'île (ordre d'enregistrement, pas l'heure de l'avis). */
export async function lireDerniersEvenements(db: Executeur, ile: string): Promise<EvenementSysteme[]> {
  const { rows } = await db.query(
    `select distinct on (systeme_id) ile, systeme_id as "systemeId", nom, sorte, stade, avis_numero as "avisNumero", heure
     from public.evenements_systemes where ile = $1 order by systeme_id, id desc`,
    [ile],
  );
  return evenements(rows);
}

/** Événements de plusieurs îles (fil des changements), du plus ancien au plus récent. */
export async function lireEvenementsDesIles(db: Executeur, iles: string[]): Promise<EvenementSysteme[]> {
  if (iles.length === 0) return [];
  const { rows } = await db.query(`${COLONNES} where ile = any($1::text[]) order by heure, id`, [iles]);
  return evenements(rows);
}
