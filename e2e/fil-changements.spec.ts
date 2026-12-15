import { type BrowserContext, expect, type Page, test } from "@playwright/test";

// US-29 (#202) : sur l'accueil, ce qui a changé pour l'île, tiré de l'historique des alertes (US-09).
// L'historique vient de e2e/preparation.ts : Guadeloupe en jaune puis en orange, Dominique en veille
// de tempête tropicale recouvrant une veille d'ouragan, le 4 décembre 2026.
async function ile(context: BrowserContext, baseURL: string | undefined, slug: string) {
  const url = baseURL ?? "http://localhost:3000";
  await context.addCookies([
    { name: "siklon-ile", value: slug, url },
    { name: "siklon-fixture-nhc", value: "actifs", url },
    { name: "siklon-fixture-vigilance", value: "orange", url },
  ]);
}

const fil = (page: Page) => page.getByRole("region", { name: "Ce qui a changé" }).filter({ visible: true });

test("les deux derniers changements de l'île, avec leur source et leur heure, mènent à sa page", async ({ page, context, baseURL }) => {
  await ile(context, baseURL, "guadeloupe");
  await page.goto("/fr");

  const lignes = fil(page).getByRole("listitem");
  await expect(lignes).toHaveCount(2);
  await expect(lignes.nth(0)).toHaveText("Guadeloupe en vigilance orangeMétéo-France · 4 décembre à 06 h 00");
  await expect(lignes.nth(1)).toHaveText("Guadeloupe en vigilance jauneMétéo-France · 4 décembre à 00 h 00");
  await expect(fil(page)).toContainText("Heures : heure des Antilles françaises.");

  await fil(page).getByRole("link", { name: /Guadeloupe en vigilance orange/ }).click();
  await expect(page).toHaveURL("/fr/iles/guadeloupe");
});

test("une île suivie par le NHC : la fin de ses veilles, la plus récente d'abord", async ({ page, context, baseURL }) => {
  await ile(context, baseURL, "dominique");
  await page.goto("/fr");

  const lignes = fil(page).getByRole("listitem");
  await expect(lignes.nth(0)).toHaveText(/^Dominique : fin de la veille de tempête tropicale \(Tropical Storm Watch\)NHC · 4 décembre à 09 h 00$/);
  await expect(lignes.nth(1)).toHaveText(/^Dominique : fin de la veille d'ouragan \(Hurricane Watch\)NHC · 4 décembre à 06 h 00$/);
});

test("en anglais", async ({ page, context, baseURL }) => {
  await ile(context, baseURL, "guadeloupe");
  await page.goto("/en");

  const region = page.getByRole("region", { name: "What changed" }).filter({ visible: true });
  await expect(region.getByRole("listitem").nth(0)).toHaveText("Guadeloupe: orange vigilanceMétéo-France · 4 December at 6:00 am");
});
