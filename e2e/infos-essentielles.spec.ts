import AxeBuilder from "@axe-core/playwright";
import { type Locator, type Page, expect, test } from "@playwright/test";
import { randomInt } from "node:crypto";

// US-14 : les informations essentielles (vigilance, délai avant passage) passent avant la carte.
// Comptes : base Postgres locale de test (voir playwright.config.ts), jamais celle du site.
test.beforeEach(async ({ page, context, baseURL }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
  await page.route(/^https:\/\/tiles\.openfreemap\.org\//, (route) => route.abort());
  const url = baseURL ?? "http://localhost:3000";
  await context.addCookies([
    { name: "siklon-fixture-nhc", value: "actifs", url },
    { name: "siklon-fixture-vigilance", value: "orange", url },
  ]);
  // Fixture : avis n° 14 de Kyle émis à 15 h UTC ; il est 19 h UTC.
  await page.clock.setFixedTime(new Date("2026-09-10T19:00:00.000Z"));
});

async function avant(premier: Locator, second: Locator) {
  const suivant = await second.elementHandle();
  return premier.evaluate((a, b) => Boolean(a.compareDocumentPosition(b!) & Node.DOCUMENT_POSITION_FOLLOWING), suivant);
}
const carte = (page: Page) => page.getByRole("region", { name: "Carte des systèmes actifs" });
const liste = (page: Page) => page.getByRole("list", { name: "Systèmes actifs" });

async function suivreGuadeloupe(page: Page, testInfo: { project: { name: string } }) {
  await page.goto("/compte/inscription");
  const champ = (libelle: string) => page.getByLabel(libelle, { exact: true }).filter({ visible: true });
  await champ("Adresse email").fill(`e2e-${testInfo.project.name}-${Date.now()}-${randomInt(1e6)}@exemple.org`);
  await champ("Mot de passe").fill("un mot de passe solide");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL("/fr/compte");
  await page.getByRole("checkbox", { name: "Guadeloupe", exact: true }).filter({ visible: true }).check();
  await page.getByRole("button", { name: "Enregistrer mes îles" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Vos îles sont enregistrées." })).toBeVisible();
}

test("sans compte, la liste des systèmes passe avant la carte", async ({ page }) => {
  await page.goto("/carte");
  await expect(liste(page)).toBeVisible();
  await expect(carte(page)).toBeAttached();
  expect(await avant(liste(page), carte(page))).toBe(true);
  await expect(page.getByRole("heading", { level: 2, name: "Guadeloupe" })).toHaveCount(0);
});

test.describe("avec une île suivie", () => {
  test("la vigilance et le passage au plus près s'affichent en haut de l'accueil, avant la carte", async ({
    page,
  }, testInfo) => {
    await suivreGuadeloupe(page, testInfo);
    await page.goto("/carte");

    const resume = page.getByRole("region", { name: "Guadeloupe" }).filter({ visible: true });
    await expect(resume.getByRole("heading", { level: 2, name: "Guadeloupe" })).toBeVisible();
    await expect(resume.getByText("Vigilance orange")).toBeVisible();
    // US-25 : l'avis de la fixture (septembre 2026) est passé à l'heure du serveur, Kyle s'éloigne.
    await expect(resume.getByRole("heading", { level: 3, name: "Kyle s'éloigne de Pointe-à-Pitre." })).toBeVisible();
    await expect(resume).toContainText("Météo-France");
    await expect(resume).toContainText("avis NHC n° 14");
    await expect(carte(page)).toBeAttached();
    expect(await avant(resume, carte(page))).toBe(true);
  });

  test("le résumé est rendu par le serveur, dans la page elle-même", async ({ page }, testInfo) => {
    await suivreGuadeloupe(page, testInfo);
    const html = await (await page.request.get("/fr/carte")).text();
    expect(html).toContain("Vigilance orange");
    // US-25 : le passage dit en mots se calcule à l'heure du serveur, il est déjà dans la page.
    expect(html).toContain("Au plus près : ");
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test(`l'accueil avec résumé respecte WCAG AA en thème ${colorScheme === "light" ? "clair" : "sombre"}`, async ({
      page,
    }, testInfo) => {
      await suivreGuadeloupe(page, testInfo);
      await page.emulateMedia({ colorScheme });
      await page.goto("/carte");
      await expect(page.getByRole("heading", { level: 2, name: "Guadeloupe" })).toBeVisible();
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(violations).toEqual([]);
    });
  }
});
