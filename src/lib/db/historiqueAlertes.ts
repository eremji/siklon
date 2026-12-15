// Historique des alertes de chaque île (US-09), table public.historique_alertes : une période par
// niveau de vigilance Météo-France, ou par code et système NHC. Écrit par la vérification des
// alertes (rôle siklon_comptes) ; une période close n'est jamais effacée.
import type { CodeAlerte } from "../nhc/watches";
import type { Niveau } from "../vigilance/niveaux";
import type { Executeur } from "./historique";

export interface PeriodeAlerte {
  ile: string;
  source: "meteo-france" | "nhc";
  /** Niveau de vigilance (jaune… gris) ou code NHC (HWR, TWR, HWA, TWA). */
  niveau: string;
  /** Identifiant NHC du système rattaché, ou null. */
  systemeId: string | null;
  /** ISO 8601. */
  debut: string;
  /** ISO 8601 ; null tant que la période est en cours. */
  fin: string | null;
}

export interface AlerteNhcObservee {
  code: CodeAlerte;
  systemeId: string;
  /** Heure d'émission de l'avis qui porte l'alerte. */
  debut: string;
}

// Une fin lue avant le début (horloges, avis daté après la lecture) reste au début.
const CLORE = "fin = greatest(debut, $2::timestamptz)";

const OUVRIR = `insert into public.historique_alertes (ile, source, niveau, systeme_id, debut)
  values ($1, $2, $3, $4, $5) on conflict do nothing`;

/**
 * Nouveau niveau de vigilance d'une île, à l'heure du bulletin : clôt la période en cours et en ouvre
 * une pour ce niveau, sauf au vert. À appeler une seule fois par changement (après l'écriture du niveau).
 */
export async function changerNiveauVigilance(
  db: Executeur,
  ile: string,
  { niveau, systemeId, heure }: { niveau: Niveau; systemeId: string | null; heure: string },
): Promise<void> {
  await db.query(
    `update public.historique_alertes set ${CLORE}
     where ile = $1 and source = 'meteo-france' and fin is null and niveau <> $3`,
    [ile, heure, niveau],
  );
  if (niveau !== "vert") await db.query(OUVRIR, [ile, "meteo-france", niveau, systemeId, heure]);
}

/**
 * Alertes NHC lues en direct pour une île, à l'heure de la lecture : clôt celles qui ont disparu et
 * ouvre celles qui apparaissent. Jamais avec des alertes de secours ou une source indisponible.
 */
export async function synchroniserAlertesNhc(
  db: Executeur,
  ile: string,
  alertes: AlerteNhcObservee[],
  heure: string,
): Promise<void> {
  const cles = alertes.map(({ code, systemeId }) => `${code} ${systemeId}`);
  await db.query(
    `update public.historique_alertes set ${CLORE}
     where ile = $1 and source = 'nhc' and fin is null and not (niveau || ' ' || systeme_id = any($3::text[]))`,
    [ile, heure, cles],
  );
  for (const { code, systemeId, debut } of alertes) {
    await db.query(OUVRIR, [ile, "nhc", code, systemeId, debut]);
  }
}

const COLONNES = `select ile, source, niveau, systeme_id as "systemeId", debut, fin from public.historique_alertes`;

type Ligne = Omit<PeriodeAlerte, "debut" | "fin"> & { debut: Date; fin: Date | null };

function periodes(rows: unknown[]): PeriodeAlerte[] {
  return (rows as Ligne[]).map((ligne) => ({ ...ligne, debut: ligne.debut.toISOString(), fin: ligne.fin?.toISOString() ?? null }));
}

/** Périodes d'alerte d'une île, de la plus ancienne à la plus récente. */
export async function lirePeriodes(db: Executeur, ile: string): Promise<PeriodeAlerte[]> {
  const { rows } = await db.query(`${COLONNES} where ile = $1 order by debut, id`, [ile]);
  return periodes(rows);
}

/** Périodes d'alerte rattachées à un système NHC, île par île, de la plus ancienne à la plus récente. */
export async function lirePeriodesDuSysteme(db: Executeur, systemeId: string): Promise<PeriodeAlerte[]> {
  const { rows } = await db.query(`${COLONNES} where systeme_id = $1 order by ile, debut, id`, [systemeId]);
  return periodes(rows);
}

/** Périodes d'alerte de plusieurs îles (fil des changements, US-29), de la plus ancienne à la plus récente. */
export async function lirePeriodesDesIles(db: Executeur, iles: string[]): Promise<PeriodeAlerte[]> {
  if (iles.length === 0) return [];
  const { rows } = await db.query(`${COLONNES} where ile = any($1::text[]) order by debut, id`, [iles]);
  return periodes(rows);
}
