import AxeBuilder from "@axe-core/playwright";
import { type BrowserContext, type Locator, expect, test } from "@playwright/test";

// Choisit la fixture NHC lue par le serveur (voir src/lib/nhc/source.ts).
// Les tests n'appellent pas le réseau : les tuiles du fond de carte sont refusées.
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/tiles\.openfreemap\.org\//, (route) => route.abort());
});

async function fixtureNhc(context: BrowserContext, baseURL: string | undefined, nom: string) {
  await context.addCookies([{ name: "siklon-fixture-nhc", value: nom, url: baseURL ?? "http://localhost:3000" }]);
}

// Valeur (dd) qui suit un libellé (dt).
function valeur(zone: Locator, libelle: string): Locator {
  return zone.locator("dt", { hasText: libelle }).locator("xpath=following-sibling::dd[1]");
}

test("la fiche d'un système s'ouvre depuis la liste et affiche son intensité et son déplacement en métrique", async ({
  page,
  context,
  baseURL,
}) => {
  await fixtureNhc(context, baseURL, "actifs");
  await page.goto("/carte");
  await page.getByRole("link", { name: "Kyle" }).click();

  await expect(page).toHaveURL(/\/systemes\/al112026$/);
  await expect(page.getByRole("heading", { level: 1, name: "Kyle" })).toBeVisible();
  // Après une navigation, Next garde la page précédente cachée dans le DOM : on cible la page visible.
  await expect(page.getByRole("main").getByText("Ouragan de catégorie 4")).toBeVisible();
  const mesures = page.getByRole("region", { name: "Intensité et déplacement" });
  await expect(valeur(mesures, "Vents maximaux soutenus")).toHaveText("220 km/h");
  await expect(valeur(mesures, "Pression centrale")).toHaveText("948 hPa");
  await expect(valeur(mesures, "Déplacement")).toHaveText("Vers l'ouest-nord-ouest à 19 km/h");
  await expect(valeur(mesures, "Position")).toHaveText("16,8° N, 58,2° O");
});

test("la fiche cite le numéro et l'heure de l'avis NHC, avec un lien vers l'avis officiel", async ({
  page,
  context,
  baseURL,
}) => {
  await fixtureNhc(context, baseURL, "actifs");
  await page.goto("/systemes/al112026");

  await expect(
    page.getByText("Source : NHC, avis n° 14 du 10 septembre à 11 h 00 (heure des Antilles françaises)."),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Avis complet (NHC), avis n° 14, en anglais" })).toHaveAttribute(
    "href",
    "https://www.nhc.noaa.gov/text/MIATCPAT1.shtml",
  );
  await expect(page.getByText("Siklon ne remplace pas les consignes officielles.")).toBeVisible();
});

// Refonte G (#206, livraison 1) : retour, titre, avis et ancienneté, carte, chiffres, puis actions.
test("la fiche suit la mise en page G : retour vers la carte, avis daté, carte du système, actions en bas", async ({
  page,
  context,
  baseURL,
}) => {
  await fixtureNhc(context, baseURL, "actifs");
  await page.goto("/systemes/al112026");

  const principal = page.getByRole("main");
  const retour = principal.getByRole("link", { name: "Carte des systèmes actifs" });
  await expect(retour).toHaveAttribute("href", "/fr/carte");
  await expect(principal.getByText(/^Avis NHC n° 14 · 10 septembre à 11 h 00 · il y a /)).toBeVisible();
  const carte = principal.getByRole("region", { name: "Carte de Kyle" });
  await expect(carte).toBeVisible();
  const avis = principal.getByRole("link", { name: /^Avis complet \(NHC\)/ });
  const partage = principal.getByRole("button", { name: "Partager cette alerte" });
  await expect(avis).toBeVisible();
  await expect(partage).toBeVisible();

  const haut = async (zone: Locator) => (await zone.boundingBox())!.y;
  const mesures = principal.getByRole("region", { name: "Intensité et déplacement" });
  expect(await haut(retour)).toBeLessThan(await haut(principal.getByRole("heading", { level: 1, name: "Kyle" })));
  expect(await haut(carte)).toBeLessThan(await haut(mesures));
  expect(await haut(mesures)).toBeLessThan(await haut(avis));
  for (const cible of [retour, avis, partage]) {
    expect((await cible.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
});

test("la fiche garde consultables les valeurs d'origine du NHC", async ({ page, context, baseURL }) => {
  await fixtureNhc(context, baseURL, "actifs");
  await page.goto("/systemes/al112026");

  const origine = page.locator("details", { hasText: "Valeurs d'origine du NHC" });
  await expect(valeur(origine, "Vents maximaux soutenus")).toBeHidden();
  await origine.getByText("Valeurs d'origine du NHC").click();

  await expect(valeur(origine, "Vents maximaux soutenus")).toHaveText("120 nœuds (140 mph)");
  await expect(valeur(origine, "Pression centrale")).toHaveText("948 mb");
  await expect(valeur(origine, "Déplacement")).toHaveText("285° à 12 mph");
});

test("la fiche d'un système qui n'est plus actif le dit et renvoie vers la carte", async ({
  page,
  context,
  baseURL,
}) => {
  await fixtureNhc(context, baseURL, "actifs");
  await page.goto("/systemes/al992026");

  await expect(page.getByRole("heading", { level: 1, name: "Système introuvable" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Voir les systèmes actifs" })).toHaveAttribute("href", "/fr/carte");
});

test("la fiche signale un flux NHC indisponible", async ({ page, context, baseURL }) => {
  await fixtureNhc(context, baseURL, "indisponible");
  await page.goto("/systemes/al112026");

  await expect(
    page.getByRole("alert").filter({ hasText: "Les données du NHC sont momentanément indisponibles." }),
  ).toBeVisible();
});

test("une adresse de fiche mal formée mène à la page introuvable", async ({ page, context, baseURL }) => {
  await fixtureNhc(context, baseURL, "actifs");
  await page.goto("/systemes/inconnu");

  await expect(page.getByRole("heading", { level: 1, name: "Page introuvable" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kyle" })).toHaveCount(0);
});

test.describe("sur un écran de 360 px", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("la fiche reste lisible sans défilement horizontal", async ({ page, context, baseURL }) => {
    await fixtureNhc(context, baseURL, "actifs");
    await page.goto("/systemes/al112026");

    await expect(page.getByRole("heading", { level: 1, name: "Kyle" })).toBeVisible();
    const largeur = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(largeur).toBeLessThanOrEqual(360);
  });
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`la fiche respecte WCAG AA en thème ${colorScheme === "light" ? "clair" : "sombre"}`, async ({
    page,
    context,
    baseURL,
  }) => {
    await fixtureNhc(context, baseURL, "actifs");
    await page.emulateMedia({ colorScheme });
    await page.goto("/systemes/al112026");
    await page.getByText("Valeurs d'origine du NHC").click();
    await expect(page.getByRole("heading", { level: 1, name: "Kyle" })).toBeVisible();

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations).toEqual([]);
  });
}

test.describe("en anglais (US-10)", () => {
  test("l'accueil et la fiche d'un système s'affichent en anglais", async ({ page, context, baseURL }) => {
    await fixtureNhc(context, baseURL, "actifs");
    await page.goto("/en/carte");

    await expect(page.getByRole("heading", { level: 2, name: "Active systems in the Atlantic" })).toBeVisible();
    const liste = page.getByRole("list", { name: "Active systems" });
    await expect(liste.getByRole("listitem").filter({ hasText: "Kyle" })).toContainText("Category 4 hurricane");
    await expect(page.getByText(/^Source: NHC, latest advisory .+ \(Atlantic Standard Time, UTC−4\)\.$/)).toBeVisible();
    await expect(page.getByRole("region", { name: "Map of active systems", exact: true })).toBeVisible();

    await liste.getByRole("link", { name: "Kyle" }).click();
    await expect(page).toHaveURL("/en/systemes/al112026");
    await expect(page).toHaveTitle("Active system · Siklon");
    const mesures = page.getByRole("region", { name: "Intensity and movement" });
    await expect(valeur(mesures, "Maximum sustained winds")).toHaveText("220 km/h");
    await expect(valeur(mesures, "Movement")).toHaveText("Toward the west-northwest at 19 km/h");
    await expect(valeur(mesures, "Position")).toHaveText("16.8° N, 58.2° W");

    await page.getByText("Original NHC values").click();
    await expect(page.getByText("120 knots (140 mph)")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Full advisory \(NHC\), advisory \d+$/ })).toBeVisible();
  });

  test("la fiche en anglais respecte WCAG AA", async ({ page, context, baseURL }) => {
    await fixtureNhc(context, baseURL, "actifs");
    await page.goto("/en/systemes/al112026");
    await expect(page.getByRole("heading", { level: 1, name: "Kyle" })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    expect(violations).toEqual([]);
  });
});
