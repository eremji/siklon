import AxeBuilder from "@axe-core/playwright";
import { type BrowserContext, expect, test } from "@playwright/test";
import { RADIUS_WATCH_KM } from "../src/lib/constantes";

// Choisit la fixture NHC lue par le serveur (voir src/lib/nhc/source.ts).
async function fixtureNhc(context: BrowserContext, baseURL: string | undefined, nom: string) {
  await context.addCookies([{ name: "siklon-fixture-nhc", value: nom, url: baseURL ?? "http://localhost:3000" }]);
}

test("le visiteur choisit son île dans la liste des îles", async ({ page, context, baseURL }) => {
  await fixtureNhc(context, baseURL, "actifs");
  await page.goto("/iles");

  await page.getByRole("link", { name: "Guadeloupe" }).click();

  await expect(page).toHaveURL(/\/iles\/guadeloupe$/);
  await expect(page.getByRole("heading", { level: 1, name: "Guadeloupe" })).toBeVisible();
});

// US-25 : les moments sont dits par rapport à l'heure du serveur, après l'avis de la fixture (septembre 2026) :
// le titre dit que Kyle s'éloigne. L'heure et la distance exactes restent sur la petite ligne.
test("la page d'une île menacée dit en mots quand chaque système passe au plus près, avec l'avis NHC", async ({
  page,
  context,
  baseURL,
}) => {
  await fixtureNhc(context, baseURL, "actifs");
  // Fixture : avis n° 14 de Kyle émis à 15 h UTC ; il est 19 h UTC.
  await page.clock.setFixedTime(new Date("2026-09-10T19:00:00.000Z"));
  await page.goto("/iles/guadeloupe");

  const menaces = page.getByRole("list", { name: "Systèmes qui menacent Guadeloupe" });
  await expect(menaces.getByRole("region")).toHaveCount(1);
  await expect(menaces).toContainText("Ouragan de catégorie 4");
  await expect(menaces.getByRole("heading", { level: 3, name: "Kyle s'éloigne de Pointe-à-Pitre." })).toBeVisible();
  await expect(menaces.getByRole("list", { name: "Chronologie du passage de Kyle" })).toBeVisible();
  await expect(menaces).toContainText("Au plus près : vendredi 11 sept. vers 3 h · environ 180 km de Pointe-à-Pitre");
  await expect(menaces).toContainText("La trajectoire peut encore changer de plusieurs dizaines de kilomètres.");
  await expect(menaces).toContainText("D'après l'avis NHC n° 14 du 10 septembre à 11 h 00 (heure locale).");
  await expect(menaces).not.toContainText(/Dans environ|Plus proche passage estimé/);
  await expect(page.getByText(`Systèmes dont la trajectoire prévue passe à moins de ${RADIUS_WATCH_KM} km de Pointe-à-Pitre`)).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "Prévisions indisponibles pour Leah et Thirteen" })).toBeVisible();
  await expect(page.getByText("Siklon ne remplace pas les consignes officielles.")).toBeVisible();

  const audit = await new AxeBuilder({ page }).analyze();
  expect(audit.violations).toEqual([]);
});

// #71 : la page île doit signaler, comme l'accueil, des moments calculés sur un avis périmé.
test("la page d'une île signale un avis NHC de plus de 6 h avant la chronologie", async ({ page, context, baseURL }) => {
  await fixtureNhc(context, baseURL, "actifs");
  // Fixture : avis n° 14 de Kyle émis à 15 h UTC ; il est 23 h UTC, soit 8 h plus tard.
  await page.clock.setFixedTime(new Date("2026-09-10T23:00:00.000Z"));
  await page.goto("/iles/guadeloupe");

  const menaces = page.getByRole("list", { name: "Systèmes qui menacent Guadeloupe" });
  const avertissement = menaces.getByText("Données possiblement obsolètes : aucun nouvel avis du NHC depuis plus de 6 h.");
  await expect(avertissement).toBeVisible();
  const [hautAvertissement, hautChronologie] = await Promise.all([
    avertissement.boundingBox(),
    menaces.getByRole("list", { name: "Chronologie du passage de Kyle" }).boundingBox(),
  ]);
  expect(hautAvertissement!.y).toBeLessThan(hautChronologie!.y);
});

test("la page indique qu'aucun système ne menace l'île", async ({ page, context, baseURL }) => {
  await fixtureNhc(context, baseURL, "vide");
  await page.goto("/iles/martinique");

  await expect(page.getByText("Aucun système ne menace Martinique pour le moment.")).toBeVisible();
  // US-12 : la réponse est datée, avec sa source.
  await expect(page.getByText(/Source : positions prévues du NHC .*Flux NHC lu le \d+ \S+ à \d{2} h \d{2}/)).toBeVisible();
  await expect(page.getByRole("list", { name: /Systèmes qui menacent/ })).toHaveCount(0);
});

test("une trajectoire prévue hors du rayon ne menace pas l'île", async ({ page, context, baseURL }) => {
  await fixtureNhc(context, baseURL, "actifs");
  // Kyle passe à environ 335 km de Fort-de-France, au-delà de RADIUS_WATCH_KM.
  await page.goto("/iles/martinique");

  await expect(page.getByText("Aucun système dont la prévision est disponible ne menace Martinique.")).toBeVisible();
  await expect(page.getByRole("list", { name: /Systèmes qui menacent/ })).toHaveCount(0);
});

test("la page signale un flux NHC indisponible sans conclure à l'absence de menace", async ({
  page,
  context,
  baseURL,
}) => {
  await fixtureNhc(context, baseURL, "indisponible");
  await page.goto("/iles/guadeloupe");

  await expect(
    page.getByRole("alert").filter({ hasText: "Les données du NHC sont momentanément indisponibles" }),
  ).toBeVisible();
  await expect(page.getByText(/Aucun système/)).toHaveCount(0);
});

test.describe("en anglais (US-10)", () => {
  test("la liste des îles donne les noms anglais et mène à la page de l'île en anglais", async ({
    page,
    context,
    baseURL,
  }) => {
    await fixtureNhc(context, baseURL, "vide");
    await page.goto("/en/iles");

    await expect(page).toHaveTitle("My island · Siklon");
    await expect(page.getByRole("heading", { level: 1, name: "My island" })).toBeVisible();
    await page.getByRole("link", { name: "Dominica", exact: true }).filter({ visible: true }).click();

    await expect(page).toHaveURL("/en/iles/dominique");
    await expect(page.getByRole("heading", { level: 1, name: "Dominica" }).filter({ visible: true })).toBeVisible();
    await expect(page).toHaveTitle("Dominica: current threats · Siklon");
    await expect(page.getByText("No system is threatening Dominica at the moment.")).toBeVisible();
  });

  test("la page d'une île menacée s'affiche en anglais et respecte WCAG AA", async ({ page, context, baseURL }) => {
    await fixtureNhc(context, baseURL, "actifs");
    // Fixture : avis n° 14 de Kyle émis à 15 h UTC ; il est 19 h UTC.
    await page.clock.setFixedTime(new Date("2026-09-10T19:00:00.000Z"));
    await page.goto("/en/iles/guadeloupe");

    const autres = page.getByRole("navigation", { name: "More about Guadeloupe" });
    for (const lien of ["Current alert", "Preparedness checklist", "Hurricane history"]) {
      await expect(autres.getByRole("link", { name: lien })).toBeVisible();
    }
    await expect(page.getByRole("heading", { level: 2, name: "Systems threatening the island" })).toBeVisible();
    const menaces = page.getByRole("list", { name: "Systems threatening Guadeloupe" });
    await expect(menaces).toContainText("Category 4 hurricane");
    await expect(menaces.getByRole("heading", { level: 3, name: "Kyle is moving away from Pointe-à-Pitre." })).toBeVisible();
    await expect(menaces.getByRole("list", { name: "Timeline of Kyle's passage" })).toBeVisible();
    await expect(menaces).toContainText("Closest: Friday 11 Sept around 3 am · about 180 km from Pointe-à-Pitre");
    await expect(menaces).toContainText("Based on NHC advisory 14 issued 10 September at 11:00 am (local time).");
    await expect(menaces).not.toContainText(/In about|Closest estimated approach/);
    await expect(page.getByRole("alert").filter({ hasText: "Forecasts unavailable for Leah and Thirteen" })).toBeVisible();

    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations).toEqual([]);
  });
});
