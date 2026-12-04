import AxeBuilder from "@axe-core/playwright";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";

// #191 : la page principale d'une île en alerte le montre en haut de page, sans passer par la sous-page.

// Choisit la fixture de vigilance lue par le serveur (voir src/lib/vigilance/fixtures.ts).
async function fixtureVigilance(context: BrowserContext, baseURL: string | undefined, nom: string) {
  await context.addCookies([{ name: "siklon-fixture-vigilance", value: nom, url: baseURL ?? "http://localhost:3000" }]);
}

function enteteIle(page: Page, nom: string) {
  return page.locator("header", { has: page.getByRole("heading", { level: 1, name: nom }) }).filter({ visible: true });
}

test("la page d'une île française en vigilance orange l'affiche en haut, avec sa source et son heure", async ({
  page,
  context,
  baseURL,
}) => {
  await fixtureVigilance(context, baseURL, "orange");
  await page.goto("/iles/guadeloupe");

  const entete = enteteIle(page, "Guadeloupe");
  await expect(entete.getByText("Vigilance orange")).toBeVisible();
  await expect(entete.getByText("Préparez-vous")).toBeVisible();
  await expect(entete.getByText(/^Source : Météo-France, mise à jour du 9 novembre à 05 h 42/)).toBeVisible();
  await expect(entete).toHaveCSS("background-color", "rgb(234, 122, 0)");
});

test("la page d'une île sous avertissement NHC l'affiche en haut et mène en un geste à l'alerte", async ({ page }) => {
  await page.goto("/iles/dominique");

  const entete = enteteIle(page, "Dominique");
  await expect(entete.getByText("Avertissement d'ouragan", { exact: true })).toBeVisible();
  await expect(entete.getByText("(Hurricane Warning)")).toBeVisible();
  await expect(entete.getByText(/^Source : NHC, données lues le /)).toBeVisible();
  await expect(entete.getByRole("link", { name: "Checklist de préparation" })).toHaveAttribute(
    "href",
    "/fr/iles/dominique/checklist",
  );

  await entete.getByRole("link", { name: "Voir l'alerte et les consignes" }).click();
  await expect(page).toHaveURL("/fr/iles/dominique/alerte");
  await expect(page.getByRole("list", { name: "Veilles et avertissements NHC en cours" }).filter({ visible: true })).toBeVisible();
});

test("la page d'une île sous veille NHC l'affiche en haut", async ({ page }) => {
  await page.goto("/iles/porto-rico");

  await expect(enteteIle(page, "Porto Rico").getByText("Veille d'ouragan", { exact: true })).toBeVisible();
});

test("sans alerte, la page d'une île garde son titre simple, sans couleur de vigilance", async ({
  page,
  context,
  baseURL,
}) => {
  await fixtureVigilance(context, baseURL, "vert");
  await page.goto("/iles/martinique");

  await expect(page.getByRole("heading", { level: 1, name: "Martinique" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Systèmes qui menacent l'île" })).toBeVisible();
  await expect(enteteIle(page, "Martinique")).toHaveCount(0);
  await expect(page.getByText(/^Vigilance /)).toHaveCount(0);
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const [ile, nom, fixture] of [
    ["guadeloupe", "Guadeloupe", "jaune"],
    ["guadeloupe", "Guadeloupe", "rouge"],
    ["guadeloupe", "Guadeloupe", "violet"],
    ["dominique", "Dominique", "vert"],
    ["porto-rico", "Porto Rico", "vert"],
  ] as const) {
    test(`la page de ${nom} en alerte (${fixture}) respecte WCAG AA en thème ${colorScheme === "light" ? "clair" : "sombre"}`, async ({
      page,
      context,
      baseURL,
    }) => {
      await fixtureVigilance(context, baseURL, fixture);
      await page.emulateMedia({ colorScheme });
      await page.goto(`/iles/${ile}`);
      await expect(enteteIle(page, nom)).toBeVisible();

      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(violations).toEqual([]);
    });
  }
}
