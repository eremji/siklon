// US-18 : bilan de la saison en cours et de la dernière saison terminée. En mode fixture, la page se
// place au 7 décembre 2026 et lit les b-decks 2026 de src/lib/saisons/__fixtures__ (Dolly, Isaias,
// Josephine) ; la base e2e ne contient HURDAT2 que jusqu'en 2005, donc 2025 est aussi provisoire (vide).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const bilan = (page: import("@playwright/test").Page, annee: number) =>
  page.getByRole("region", { name: `Saison ${annee}` }).filter({ visible: true });

test("la page montre la dernière saison terminée d'abord, puis la précédente", async ({ page }) => {
  await page.goto("/saisons");
  await expect(page.getByRole("heading", { level: 1, name: "Saisons cycloniques" })).toBeVisible();
  await expect(bilan(page, 2026)).toBeVisible();
  const titres = await page.getByRole("main").getByRole("heading", { level: 2 }).allTextContents();
  expect(titres).toEqual(["Saison 2026", "Saison 2025"]);
  await expect(bilan(page, 2026).getByText("Terminée")).toBeVisible();
});

test("chaque bilan compare ses compteurs à la moyenne, en toutes lettres", async ({ page }) => {
  await page.goto("/saisons");
  const compteurs = bilan(page, 2026).getByRole("list", { name: "Bilan de la saison 2026" }).getByRole("listitem");
  await expect(compteurs).toHaveText([
    /^3\s*tempêtes nommées\s*11 de moins que la moyenne \(14\)$/,
    /^1\s*ouragan\s*6 de moins que la moyenne \(7\)$/,
    /^1\s*ouragan majeur\s*2 de moins que la moyenne \(3\)$/,
  ]);
});

test("une saison absente de HURDAT2 est provisoire et cite sa source avec l'heure du NHC", async ({ page }) => {
  await page.goto("/saisons");
  const saison = bilan(page, 2026);
  await expect(saison.getByText("Données provisoires")).toBeVisible();
  await expect(saison.getByText(/mis à jour le 22 octobre 2026 à 20 h 36 UTC/)).toBeVisible();
  await expect(page.getByText("Siklon ne remplace pas les consignes officielles", { exact: false }).first()).toBeVisible();
});

test("chaque système ouvre sa fiche, même avant sa publication dans HURDAT2", async ({ page }) => {
  await page.goto("/saisons");
  const systemes = bilan(page, 2026).getByRole("list", { name: "Systèmes de la saison 2026" }).getByRole("listitem");
  await expect(systemes).toHaveCount(3);
  await expect(systemes.first()).toContainText("Près de Saint-Martin, Saint-Barthélemy et Porto Rico");
  await systemes.first().getByRole("link").click();
  await expect(page).toHaveURL(/\/fr\/historique\/AL042026$/);
  await expect(page.getByRole("heading", { level: 1, name: "Dolly (2026)" })).toBeVisible();
  await expect(page.getByText("Données provisoires").filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("img", { name: /^Carte de la trajectoire/ })).toBeVisible();
});

test("une carte montre les trajectoires de la saison, chacune nommée avec sa catégorie", async ({ page }) => {
  await page.goto("/saisons");
  const carte = bilan(page, 2026).getByRole("img", { name: "Carte des trajectoires de la saison 2026, 3 systèmes nommés" });
  await expect(carte).toBeVisible();
  await expect(carte.locator("polyline[data-trace]")).toHaveCount(3);
  await expect(carte.locator('[data-intensite="majeur"]')).toHaveCount(1);
  await expect(carte.locator("text[data-nom]")).toHaveText(["Dolly · tempête", "Isaias · cat. 3", "Josephine · tempête"]);
  await expect(bilan(page, 2026).getByText("Ouragan majeur (catégorie 3 et plus)")).toBeVisible();
  // 2025 n'a aucun système nommé dans les données e2e : pas de carte.
  await expect(bilan(page, 2025).getByRole("img")).toHaveCount(0);
});

test("la page des saisons existe en anglais", async ({ page }) => {
  await page.goto("/en/saisons");
  await expect(page.getByRole("heading", { level: 1, name: "Hurricane seasons" })).toBeVisible();
  await expect(page.getByRole("region", { name: "2026 season" }).getByText("Preliminary data")).toBeVisible();
});

test("la page des saisons respecte les règles d'accessibilité", async ({ page }) => {
  await page.goto("/saisons");
  await expect(bilan(page, 2026)).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations).toEqual([]);
});
