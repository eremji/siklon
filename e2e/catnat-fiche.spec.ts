// US-20 : arrêtés de catastrophe naturelle sur la fiche d'un cyclone passé. Ces tests demandent les fixtures
// synthétiques de e2e/fixtures/ (HURDAT2, puis catnat), importées en CI et dans siklon_e2e.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const BRAVO_2005 = "AL122005";
const CHARLIE_1989 = "AL091989";
const ALPHA_1990 = "AL051990";

const bloc = (page: Page, nom = "Catastrophe naturelle") => page.getByRole("region", { name: nom }).filter({ visible: true });

test("la fiche ouverte depuis une île française liste les communes reconnues", async ({ page }) => {
  await page.goto("/iles/guadeloupe/historique");
  await page.getByRole("link", { name: /Bravo/ }).filter({ visible: true }).click();
  await expect(page).toHaveURL(new RegExp(`/historique/${BRAVO_2005}\\?ile=guadeloupe$`));

  await expect(bloc(page).getByText(/^Communes reconnues en état de catastrophe naturelle pour un événement survenu du \d+ au \d+ septembre 2005/)).toBeVisible();
  await expect(bloc(page).getByRole("heading", { level: 3 })).toHaveText([
    "Arrêté du 20 septembre 2005, publié au Journal officiel le 22 septembre 2005",
    "Arrêté du 28 octobre 2005, publié au Journal officiel le 5 novembre 2005",
  ]);
  await expect(bloc(page).getByRole("listitem")).toHaveText([
    "Vents cycloniques : Basse-Terre, Pointe-à-Pitre",
    "Chocs mécaniques liés à l'action des vagues : Pointe-à-Pitre",
    "Inondations et coulées de boue : Les Abymes",
  ]);
  await expect(bloc(page).getByText(/déclarez le sinistre à votre assureur au plus tard 30 jours/)).toBeVisible();
  await expect(bloc(page).getByRole("link", { name: /service-public\.gouv\.fr/ })).toHaveAttribute(
    "href",
    "https://www.service-public.gouv.fr/particuliers/vosdroits/F3076",
  );
  await expect(bloc(page).getByText(/Fichier du 15 janvier 2006\.$/)).toBeVisible();
});

test("sans arrêté, le bloc le dit ; avant la base, il dit qu'elle ne remonte pas si loin", async ({ page }) => {
  for (const [adresse, phrase] of [
    [`/historique/${ALPHA_1990}?ile=guadeloupe`, /^Aucun arrêté de catastrophe naturelle connu .+ plusieurs semaines après l'événement\.$/],
    [`/historique/${CHARLIE_1989}?ile=guadeloupe`, /^La base GASPAR ne recense aucun arrêté avant 1990\.$/],
    [`/historique/${BRAVO_2005}?ile=saint-martin`, /^La base GASPAR ne recense pas les arrêtés de Saint-Martin\.$/],
  ] as const) {
    await page.goto(adresse);
    await expect(bloc(page).getByText(phrase), adresse).toBeVisible();
    await expect(bloc(page).getByRole("heading", { level: 3 })).toHaveCount(0);
  }
});

test("rien pour une île non française ni pour une fiche ouverte sans île", async ({ page }) => {
  for (const adresse of [`/historique/${BRAVO_2005}?ile=dominique`, `/historique/${BRAVO_2005}`]) {
    await page.goto(adresse);
    await expect(page.getByRole("img", { name: /^Carte de la trajectoire/ })).toBeVisible();
    await expect(bloc(page)).toHaveCount(0);
  }
});

test("le bloc existe en anglais", async ({ page }) => {
  await page.goto(`/en/historique/${BRAVO_2005}?ile=martinique`);
  await expect(bloc(page, "Natural disaster").getByRole("listitem")).toHaveText(["Floods and mudslides: Fort-de-France"]);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`le bloc tient à 360 px et respecte WCAG AA en thème ${colorScheme === "light" ? "clair" : "sombre"}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`/historique/${BRAVO_2005}?ile=guadeloupe`);
    await expect(bloc(page).getByRole("listitem")).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    const { violations } = await new AxeBuilder({ page })
      .include('main section[aria-label="Catastrophe naturelle"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations).toEqual([]);
  });
}
