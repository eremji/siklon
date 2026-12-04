import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import pg from "pg";

// Chronologie des alertes d'un système (US-09). L'historique est écrit par la vérification de chaque
// minute, que les e2e ne lancent pas : quelques périodes de Kyle (fixture « actifs ») sont ajoutées dans
// la base jetable des e2e. Ajout idempotent, sous verrou, sans suppression : les projets mobile et
// desktop tournent en même temps sur la même base.
const PERIODES = [
  ["guadeloupe", "meteo-france", "jaune", "2026-12-04T04:00:00Z", "2026-12-04T10:00:00Z"],
  ["guadeloupe", "meteo-france", "orange", "2026-12-04T10:00:00Z", null],
  // La veille d'ouragan recouvre le milieu de la veille de tempête tropicale.
  ["dominique", "nhc", "TWA", "2026-12-04T01:00:00Z", "2026-12-04T13:00:00Z"],
  ["dominique", "nhc", "HWA", "2026-12-04T04:00:00Z", "2026-12-04T10:00:00Z"],
] as const;

test.beforeAll(async () => {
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
    await client.query("commit");
  } finally {
    await client.end();
  }
});

test.beforeEach(async ({ page, context, baseURL }) => {
  await page.route(/^https:\/\/tiles\.openfreemap\.org\//, (route) => route.abort());
  await context.addCookies([{ name: "siklon-fixture-nhc", value: "actifs", url: baseURL ?? "http://localhost:3000" }]);
});

test("la fiche du système montre la chronologie de ses alertes, île par île, avec la durée de chaque niveau", async ({ page }) => {
  await page.goto("/fr/systemes/al112026");

  const chronologie = page.getByRole("region", { name: "Chronologie des alertes" });
  await expect(chronologie.getByText("les alertes antérieures ne sont pas couvertes", { exact: false })).toBeVisible();

  const [jaune, orange] = await chronologie.getByRole("list", { name: "Guadeloupe" }).getByRole("listitem").all();
  await expect(jaune).toContainText("Vigilance jaune");
  await expect(jaune).toContainText("Du 4 décembre à 00 h 00 au 4 décembre à 06 h 00");
  await expect(jaune).toContainText("Durée : 6 h");
  await expect(jaune).toContainText("Source : vigilance Météo-France");
  await expect(orange).toContainText("Depuis le 4 décembre à 06 h 00, en cours");

  // Île sans vigilance Météo-France : seule l'alerte NHC la plus grave à chaque instant.
  const dominique = chronologie.getByRole("list", { name: "Dominique" }).getByRole("listitem");
  await expect(dominique).toHaveCount(3);
  await expect(dominique.nth(0)).toContainText("Veille de tempête tropicale (Tropical Storm Watch)");
  await expect(dominique.nth(0)).toContainText("Durée : 3 h");
  await expect(dominique.nth(1)).toContainText("Veille d'ouragan (Hurricane Watch)");
  await expect(dominique.nth(1)).toContainText("Durée : 6 h");
  await expect(dominique.nth(2)).toContainText("Veille de tempête tropicale (Tropical Storm Watch)");
  await expect(dominique.nth(2)).toContainText("Durée : 3 h");

  await expect(chronologie.getByText(/Historique lu le .+ \(heure des Antilles françaises\)/)).toBeVisible();
});

test("la chronologie est lisible en anglais", async ({ page }) => {
  await page.goto("/en/systemes/al112026");

  const chronologie = page.getByRole("region", { name: "Alert timeline" });
  await expect(chronologie.getByRole("list", { name: "Dominica" }).getByRole("listitem").nth(1)).toContainText("Hurricane Watch");
  await expect(chronologie.getByText("Recorded by Siklon since 4 December 2026: earlier alerts are not covered.")).toBeVisible();
});

for (const theme of ["light", "dark"] as const) {
  test(`la chronologie respecte le contraste AA en thème ${theme === "light" ? "clair" : "sombre"}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/fr/systemes/al112026");
    await expect(page.getByRole("list", { name: "Guadeloupe" })).toBeVisible();

    const resultats = await new AxeBuilder({ page }).include(`section[aria-labelledby="titre-chronologie"]`).analyze();
    expect(resultats.violations).toEqual([]);
  });
}
