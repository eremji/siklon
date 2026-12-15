import { type Locator, type Page, expect, test } from "@playwright/test";
import { randomInt } from "node:crypto";

// US-14 : les informations essentielles passent avant la carte. Depuis l'US-24 (décision du
// 2026-12-15), la vigilance et le passage des îles suivies sont sur l'accueil
// (e2e/accueil-consigne-ile.spec.ts) : /carte commence par la liste des systèmes.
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

test("la liste des systèmes passe avant la carte, sans résumé d'île", async ({ page }) => {
  await page.goto("/carte");
  await expect(liste(page)).toBeVisible();
  await expect(carte(page)).toBeAttached();
  expect(await avant(liste(page), carte(page))).toBe(true);
  await expect(page.getByRole("heading", { level: 2, name: "Guadeloupe" })).toHaveCount(0);
});
