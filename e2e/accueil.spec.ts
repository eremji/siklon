import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Les tests n'appellent pas le réseau : les tuiles du fond de carte sont refusées.
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/tiles\.openfreemap\.org\//, (route) => route.abort());
});

test("la page d'accueil affiche le nom de l'application et la mention officielle", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Siklon" })).toBeVisible();
  await expect(page.getByText("Siklon ne remplace pas les consignes officielles.")).toBeVisible();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`la page d'accueil respecte WCAG AA en thème ${colorScheme === "light" ? "clair" : "sombre"}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations).toEqual([]);
  });
}

test("la pastille de catégorie est alignée en haut de chaque système, avec son nom", async ({ page }) => {
  await page.goto("/carte");
  const systemes = page.getByRole("list", { name: "Systèmes actifs" }).getByRole("listitem");
  await expect(systemes.first()).toBeVisible();

  for (const systeme of await systemes.all()) {
    const pastille = await systeme.locator(":scope > [aria-hidden='true']").boundingBox();
    const nom = await systeme.getByRole("link").first().boundingBox();
    expect(Math.abs(pastille!.y - nom!.y)).toBeLessThanOrEqual(2);
  }
});

// US-18, livraison 3 : en mode fixture, la saison 2026 vient des b-decks de src/lib/saisons/__fixtures__.
test("en bas de l'accueil, le résumé de la saison cite sa source et mène au bilan", async ({ page }) => {
  await page.goto("/");
  const resume = page.getByRole("link", { name: "Saison 2026 : 3 tempêtes nommées, dont 1 ouragan" }).filter({ visible: true });
  await expect(resume).toBeVisible();
  await expect(
    page.getByText("Source : « best tracks » provisoires du National Hurricane Center (NHC), mis à jour le 22 octobre 2026 à 20 h 36 UTC.").filter({ visible: true }),
  ).toBeVisible();
  expect((await resume.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await resume.click();
  await expect(page).toHaveURL("/fr/saisons");
  await expect(page.getByRole("heading", { level: 1, name: "Saisons cycloniques" })).toBeVisible();
});
