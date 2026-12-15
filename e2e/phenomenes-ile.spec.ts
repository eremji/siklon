import AxeBuilder from "@axe-core/playwright";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";

// US-30 : sous l'en-tête de vigilance, les phénomènes en cause, leur niveau et leur chronologie.

// Choisit la fixture de vigilance lue par le serveur (voir src/lib/vigilance/fixtures.ts).
async function fixtureVigilance(context: BrowserContext, baseURL: string | undefined, nom: string) {
  await context.addCookies([{ name: "siklon-fixture-vigilance", value: nom, url: baseURL ?? "http://localhost:3000" }]);
}

const section = (page: Page, nom: string) => page.getByRole("region", { name: nom }).filter({ visible: true });

test("une île en vigilance orange liste ses deux phénomènes, du plus fort au plus faible, avec la source", async ({
  page,
  context,
  baseURL,
}) => {
  await fixtureVigilance(context, baseURL, "orange");
  await page.goto("/iles/guadeloupe");

  const phenomenes = section(page, "Phénomènes en vigilance");
  const lignes = phenomenes.getByRole("listitem");
  await expect(lignes).toHaveCount(2);
  await expect(lignes.nth(0).getByRole("heading")).toHaveText("Vent");
  await expect(lignes.nth(0).getByText("Orange", { exact: true })).toHaveCSS("background-color", "rgb(234, 122, 0)");
  // Les étapes de la fixture sont passées : seule l'étape en cours est dite.
  await expect(lignes.nth(0)).toContainText("Orange depuis le 10 novembre 6 h");
  await expect(lignes.nth(1).getByRole("heading")).toHaveText("Vagues et submersion");
  await expect(lignes.nth(1).getByText("Jaune", { exact: true })).toBeVisible();
  await expect(phenomenes.getByText("Cyclone")).toHaveCount(0);
  await expect(phenomenes.getByText(/^Source : Météo-France, mise à jour du 9 novembre à 05 h 42/)).toBeVisible();
});

test("une île toute verte n'a pas de section des phénomènes", async ({ page, context, baseURL }) => {
  await fixtureVigilance(context, baseURL, "vert");
  await page.goto("/iles/martinique");

  await expect(page.getByRole("heading", { level: 1, name: "Martinique" }).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Phénomènes en vigilance" })).toHaveCount(0);
});

test("en anglais, les phénomènes et leur chronologie sont traduits", async ({ page, context, baseURL }) => {
  await fixtureVigilance(context, baseURL, "orange");
  await page.goto("/en/iles/guadeloupe");

  const phenomenes = section(page, "Phenomena under vigilance");
  await expect(phenomenes.getByRole("listitem").nth(0).getByRole("heading")).toHaveText("Wind");
  await expect(phenomenes).toContainText("Orange since 6 am on 10 November");
  await expect(phenomenes.getByText(/^Source: Météo-France, updated/)).toBeVisible();
});

test("en vigilance rouge, la section passe sous les actions de l'en-tête", async ({ page, context, baseURL }) => {
  await fixtureVigilance(context, baseURL, "rouge");
  await page.goto("/iles/guadeloupe");

  const checklist = page.locator("header").filter({ visible: true }).getByRole("link", { name: "Checklist de préparation" });
  const titre = section(page, "Phénomènes en vigilance").getByRole("heading", { level: 2 });
  await expect(titre).toBeVisible();
  const [action, phenomenes] = [await checklist.boundingBox(), await titre.boundingBox()];
  expect(phenomenes!.y).toBeGreaterThan(action!.y + action!.height);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`la section est accessible en thème ${colorScheme === "light" ? "clair" : "Veilleuse"}`, async ({
    page,
    context,
    baseURL,
  }) => {
    await page.emulateMedia({ colorScheme });
    await fixtureVigilance(context, baseURL, "orange");
    await page.goto("/iles/guadeloupe");
    await expect(section(page, "Phénomènes en vigilance")).toBeVisible();

    const { violations } = await new AxeBuilder({ page })
      .include("main")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations).toEqual([]);
  });
}
