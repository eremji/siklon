// US-19 : mesures des stations Météo-France sur la fiche d'un cyclone passé. Ces tests demandent les
// fixtures synthétiques de e2e/fixtures/ (HURDAT2, puis mesures), importées en CI et dans siklon_e2e.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const BRAVO_2005 = "AL122005";
const CHARLIE_1989 = "AL091989";
const ALPHA_1990 = "AL051990";
const SANS_NOM_1899 = "AL031899";

const bloc = (page: Page, nom = "Mesuré sur l'île") => page.getByRole("region", { name: nom }).filter({ visible: true });

test("la fiche ouverte depuis une île affiche ce que ses stations ont mesuré", async ({ page }) => {
  await page.goto("/iles/guadeloupe/historique");
  await page.getByRole("link", { name: /Bravo/ }).filter({ visible: true }).click();
  await expect(page).toHaveURL(new RegExp(`/historique/${BRAVO_2005}\\?ile=guadeloupe$`));

  const valeurs = bloc(page).getByRole("definition");
  await expect(valeurs).toHaveCount(3);
  await expect(valeurs.nth(0)).toContainText("260 km/h (140 nœuds)");
  await expect(valeurs.nth(0)).toContainText("Le Raizet, le 11 septembre à 01 h 48");
  // La station a cessé de mesurer le vent au plus fort, mais pas la pression.
  await expect(valeurs.nth(0)).toContainText("Relevés incomplets (15 heures sur 29) : la rafale a pu être plus forte.");
  await expect(valeurs.nth(1)).toContainText("148 km/h (80 nœuds)");
  await expect(valeurs.nth(2)).toContainText("931,4 hPa");
  await expect(valeurs.nth(2)).not.toContainText("incomplets");
  await expect(
    bloc(page).getByText(
      "Au plus près, le vent moyen atteignait 269 km/h (145 nœuds) autour du centre, selon le NHC ; la station a mesuré une rafale de 260 km/h (140 nœuds).",
    ),
  ).toBeVisible();
  await expect(bloc(page).getByText(/^Source : Météo-France, données climatologiques .+ Import du \d{1,2} \S+ \d{4}\.$/)).toBeVisible();
});

test("une grandeur jamais relevée est dite « non mesurée »", async ({ page }) => {
  await page.goto(`/historique/${CHARLIE_1989}?ile=guadeloupe`);
  await expect(bloc(page).getByRole("definition").nth(0)).toHaveText("Non mesurée");
  await expect(bloc(page).getByRole("definition").nth(2)).toContainText("978,0 hPa");
  await expect(bloc(page).getByText(/Au plus près/)).toHaveCount(0);
});

test("sans mesure, une phrase dit pourquoi", async ({ page }) => {
  for (const [adresse, phrase] of [
    [`/historique/${ALPHA_1990}?ile=guadeloupe`, "Aucune mesure : les stations de l'île n'ont rien relevé pendant ce cyclone."],
    [`/historique/${SANS_NOM_1899}?ile=guadeloupe`, "Aucune mesure : nos données couvrent les saisons 1950 à 2005."],
    [`/historique/${BRAVO_2005}?ile=dominique`, "Aucune mesure : Météo-France n'a pas de station sur cette île."],
  ]) {
    await page.goto(adresse);
    await expect(bloc(page).getByText(phrase), adresse).toBeVisible();
    await expect(bloc(page).getByRole("definition")).toHaveCount(0);
  }
});

test("la fiche ouverte sans île n'affiche pas le bloc", async ({ page }) => {
  await page.goto(`/historique/${BRAVO_2005}`);
  await expect(page.getByRole("img", { name: /^Carte de la trajectoire/ })).toBeVisible();
  await expect(bloc(page)).toHaveCount(0);
});

test("le bloc existe en anglais", async ({ page }) => {
  await page.goto(`/en/historique/${BRAVO_2005}?ile=martinique`);
  const mesures = bloc(page, "Measured on the island");
  await expect(mesures.getByText("Strongest gust")).toBeVisible();
  await expect(mesures.getByRole("definition").nth(0)).toContainText("Lamentin, 10 September at 11:35 pm");
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`le bloc tient à 360 px et respecte WCAG AA en thème ${colorScheme === "light" ? "clair" : "sombre"}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(`/historique/${BRAVO_2005}?ile=guadeloupe`);
    await expect(bloc(page).getByRole("definition")).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    const { violations } = await new AxeBuilder({ page })
      .include('main section[aria-label="Mesuré sur l\'île"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations).toEqual([]);
  });
}
