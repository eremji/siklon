// Préparation de la base jetable des e2e, une fois avant tous les tests (globalSetup).
// Historique des alertes de Kyle (US-09, e2e/chronologie-alertes.spec.ts) : la vérification de chaque
// minute, qui l'écrit d'habitude, ne tourne pas en e2e. Il est ajouté avant toute visite, car sa lecture
// est en cache une minute et d'autres fichiers ouvrent la même fiche. Ajout idempotent, sans suppression :
// la base locale garde les données d'un passage à l'autre.
import pg from "pg";

const PERIODES = [
  ["guadeloupe", "meteo-france", "jaune", "2026-12-04T04:00:00Z", "2026-12-04T10:00:00Z"],
  ["guadeloupe", "meteo-france", "orange", "2026-12-04T10:00:00Z", null],
  // La veille d'ouragan recouvre le milieu de la veille de tempête tropicale.
  ["dominique", "nhc", "TWA", "2026-12-04T01:00:00Z", "2026-12-04T13:00:00Z"],
  ["dominique", "nhc", "HWA", "2026-12-04T04:00:00Z", "2026-12-04T10:00:00Z"],
] as const;

// Événements de Kyle pour la Guadeloupe (US-29, livraison 3), avant ses vigilances : l'accueil, qui
// montre les deux derniers changements de l'île, reste inchangé.
const EVENEMENTS = [
  ["entree-rayon", "TS", "12", "2026-12-03T15:00:00Z"],
  ["categorie", "HU1", "13", "2026-12-03T21:00:00Z"],
] as const;

export default async function preparation() {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgresql://localhost:5432/siklon_e2e" });
  await client.connect();
  try {
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(9)");
    for (const [ile, source, niveau, debut, fin] of PERIODES) {
      await client.query(
        `insert into public.historique_alertes (ile, source, niveau, systeme_id, debut, fin)
         select $1, $2, $3, 'al112026', $4, $5 where not exists (
           select 1 from public.historique_alertes
           where ile = $1 and source = $2 and niveau = $3 and systeme_id = 'al112026' and debut = $4)`,
        [ile, source, niveau, debut, fin],
      );
    }
    for (const [sorte, stade, avis, heure] of EVENEMENTS) {
      await client.query(
        `insert into public.evenements_systemes (ile, systeme_id, nom, sorte, stade, avis_numero, heure)
         values ('guadeloupe', 'al112026', 'Kyle', $1, $2, $3, $4) on conflict do nothing`,
        [sorte, stade, avis, heure],
      );
    }
    await client.query("commit");
  } finally {
    await client.end();
  }
}
