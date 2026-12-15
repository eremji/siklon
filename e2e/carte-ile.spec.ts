import AxeBuilder from "@axe-core/playwright";
import { type Locator, type Page, expect, test } from "@playwright/test";
import { randomInt } from "node:crypto";

// US-28 (#201) : centrer la carte sur une île, avec son cercle de surveillance et ses distances.
// Comptes : base Postgres locale de test (voir playwright.config.ts), jamais celle du site.
const url = (baseURL: string | undefined) => baseURL ?? "http://localhost:3000";

test.beforeEach(async ({ page, context, baseURL }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
  await page.route(/^https:\/\/tiles\.openfreemap\.org\//, (route) => route.abort());
  await context.addCookies([
    { name: "siklon-fixture-nhc", value: "actifs", url: url(baseURL) },
    { name: "siklon-fixture-vigilance", value: "orange", url: url(baseURL) },
  ]);
});

const carte = (page: Page) => page.getByRole("region", { name: "Carte des systèmes actifs" }).filter({ visible: true });
const liste = (page: Page) => page.getByRole("list", { name: "Systèmes actifs" }).filter({ visible: true });
const boutons = (page: Page) => page.getByRole("group", { name: "Centrer la carte sur une île" }).filter({ visible: true });
const texte = (page: Page, contenu: string) => page.getByText(contenu, { exact: true }).filter({ visible: true });

async function avant(premier: Locator, second: Locator) {
  const suivant = await second.elementHandle();
  return premier.evaluate((a, b) => Boolean(a.compareDocumentPosition(b!) & Node.DOCUMENT_POSITION_FOLLOWING), suivant);
}

async function connexionEconome(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true, effectiveType: "4g" } });
  });
}

async function suivre(page: Page, projet: string, iles: string[]) {
  await page.goto("/compte/inscription");
  const champ = (libelle: string) => page.getByLabel(libelle, { exact: true }).filter({ visible: true });
  await champ("Adresse email").fill(`e2e-${projet}-${Date.now()}-${randomInt(1e6)}@exemple.org`);
  await champ("Mot de passe").fill("un mot de passe solide");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL("/fr/compte");
  for (const ile of iles) {
    await page.getByRole("checkbox", { name: ile, exact: true }).filter({ visible: true }).check();
  }
  await page.getByRole("button", { name: "Enregistrer mes îles" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Vos îles sont enregistrées." })).toBeVisible();
}

test("avec plusieurs îles suivies, toucher une île recentre la carte et recalcule les distances", async ({ page }, testInfo) => {
  await suivre(page, testInfo.project.name, ["Guadeloupe", "Saint-Martin"]);

  // #231, puis US-24 (décision du 2026-12-15) : les passages sont sur l'accueil, sous chaque île.
  // Kyle menace les deux îles suivies : chacune a son bloc de passage, avec son nom propre.
  await page.goto("/");
  const passages = page.getByRole("region", { name: /^Kyle /, includeHidden: false }).filter({ visible: true });
  await expect(passages).toHaveCount(2);
  await expect(passages.nth(0)).toHaveAccessibleName(/Pointe-à-Pitre/);
  await expect(passages.nth(1)).toHaveAccessibleName(/Marigot/);
  const identifiants = await passages.evaluateAll((blocs) => blocs.map((bloc) => bloc.getAttribute("aria-labelledby")));
  expect(new Set(identifiants).size).toBe(2);
  const { violations: reperes } = await new AxeBuilder({ page }).withRules(["landmark-unique", "duplicate-id-aria"]).analyze();
  expect(reperes.map(({ id }) => id)).toEqual([]);

  await page.goto("/carte");

  // Même vigilance pour les deux : la carte s'ouvre sur la plus proche d'un système, la Guadeloupe.
  const guadeloupe = boutons(page).getByRole("button", { name: "Guadeloupe" });
  const saintMartin = boutons(page).getByRole("button", { name: "Saint-Martin" });
  await expect(guadeloupe).toHaveAttribute("aria-pressed", "true");
  await expect(saintMartin).toHaveAttribute("aria-pressed", "false");
  expect((await saintMartin.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  await expect(texte(page, "Distance à Pointe-à-Pitre · estimation Siklon")).toBeVisible();
  expect(await avant(boutons(page), carte(page))).toBe(true);
  expect(await avant(carte(page), liste(page))).toBe(true);

  await expect(carte(page).locator(".maplibregl-map")).toHaveAttribute("aria-busy", "false", { timeout: 15_000 });
  // Une marque sur le dessin : elle disparaîtrait si la carte était recréée.
  await carte(page).locator("canvas").evaluate((canvas) => canvas.setAttribute("data-marque", "1"));
  await saintMartin.click();

  await expect(saintMartin).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL("/fr/carte?ile=saint-martin");
  await expect(texte(page, "Cercle de 300 km autour de Marigot")).toBeVisible();
  await expect(texte(page, "Distance à Marigot · estimation Siklon")).toBeVisible();
  await expect(liste(page).getByRole("listitem").filter({ hasText: "Kyle" })).toContainText("km de Marigot");
  await expect(carte(page).getByRole("group", { name: "Saint-Martin, cercle de 300 km autour de Marigot" })).toBeInViewport();
  await expect(carte(page).locator("canvas")).toHaveAttribute("data-marque", "1");

  const { violations } = await new AxeBuilder({ page }).include("section[aria-labelledby=titre-systemes]").analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  const debord = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(debord).toBeLessThanOrEqual(0);
});

test("sans compte, l'île mémorisée a son cercle sur la carte de secours, sans bouton", async ({ page, context, baseURL }) => {
  await connexionEconome(page);
  await context.addCookies([{ name: "siklon-ile", value: "martinique", url: url(baseURL) }]);
  await page.goto("/carte");

  const dessin = carte(page).getByRole("img", { name: "Carte simplifiée des systèmes actifs" });
  await expect(dessin.locator("[data-cercle]")).toBeVisible();
  await expect(dessin.locator("path[data-terres]")).toBeVisible();
  await expect(dessin.getByText("Martinique")).toBeVisible();
  await expect(texte(page, "Distance à Fort-de-France · estimation Siklon")).toBeVisible();
  await expect(boutons(page)).toHaveCount(0);
});

test("l'île demandée dans l'adresse est centrée, la carte avant la liste", async ({ page }) => {
  await page.goto("/carte?ile=barbade");

  await expect(texte(page, "Cercle de 300 km autour de Bridgetown")).toBeVisible();
  await expect(texte(page, "Distance à Bridgetown · estimation Siklon")).toBeVisible();
  expect(await avant(carte(page), liste(page))).toBe(true);
});

test("sans île, ou avec une île inconnue, la carte reste celle des systèmes", async ({ page }) => {
  await page.goto("/carte?ile=atlantide");

  await expect(liste(page)).toBeVisible();
  await expect(page.getByText(/Cercle de|Distance à/)).toHaveCount(0);
});

test("depuis la page d'une île, « Voir sur la carte » ouvre la carte sur elle, puis sur une autre", async ({ page }) => {
  for (const [slug, ville] of [
    ["barbade", "Bridgetown"],
    ["martinique", "Fort-de-France"],
  ]) {
    await page.goto(`/iles/${slug}`);
    await page.getByRole("link", { name: "Voir sur la carte" }).filter({ visible: true }).click();
    await expect(page).toHaveURL(`/fr/carte?ile=${slug}`);
    await expect(texte(page, `Cercle de 300 km autour de ${ville}`)).toBeVisible();
  }

  // Retour dans l'application, sans rechargement : la carte gardée en mémoire suit la nouvelle adresse.
  await page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Carte" }).click();
  await expect(page).toHaveURL("/fr/carte");
  await expect(page.getByText(/Cercle de/).filter({ visible: true })).toHaveCount(0);
});
