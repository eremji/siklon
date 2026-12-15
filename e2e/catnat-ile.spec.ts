// US-20 : arrêtés de catastrophe naturelle liés aux cyclones sur la page historique d'une île. Ces tests demandent
// les fixtures synthétiques de e2e/fixtures/ (HURDAT2 jusqu'en 2005, puis catnat), importées en CI et dans
// siklon_e2e. Leurs arrêtés datent tous de 2005 au plus tard : hors des 20 dernières années, le compte est nul.
// Les comptes non nuls sont couverts par les tests Vitest du bloc et de la base.
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const bloc = (page: Page, nom = "Catastrophe naturelle") => page.getByRole("region", { name: nom }).filter({ visible: true });

test("la page de l'île compte les arrêtés liés aux cyclones sur 20 ans, avec la source datée", async ({ page }) => {
  await page.goto("/iles/guadeloupe/historique");
  await expect(
    bloc(page).getByText(
      /^Depuis le \d+ \S+ \d{4} \(20 ans\), aucun arrêté de catastrophe naturelle lié à un cyclone n'a été publié au Journal officiel pour les communes de l'île\.$/,
    ),
  ).toBeVisible();
  await expect(bloc(page).getByText(/^Un arrêté est lié à un cyclone .+ moins de 300 km de Pointe-à-Pitre\./)).toBeVisible();
  await expect(bloc(page).getByText(/Fichier du 15 janvier 2006\.$/)).toBeVisible();
  await expect(bloc(page).getByRole("link", { name: "Base GASPAR sur data.gouv.fr" })).toBeVisible();
});

test("Saint-Martin et Saint-Barthélemy : la base ne les couvre pas", async ({ page }) => {
  for (const [ile, nom] of [
    ["saint-martin", "Saint-Martin"],
    ["saint-barthelemy", "Saint-Barthélemy"],
  ] as const) {
    await page.goto(`/iles/${ile}/historique`);
    await expect(bloc(page).getByText(`La base GASPAR ne recense pas les arrêtés de ${nom}.`)).toBeVisible();
    await expect(bloc(page).getByText(/^Depuis le/)).toHaveCount(0);
  }
});

test("rien pour une île non française", async ({ page }) => {
  await page.goto("/iles/dominique/historique");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 }).filter({ visible: true }).first()).toBeVisible();
  await expect(bloc(page)).toHaveCount(0);
});

test("le bloc existe en anglais", async ({ page }) => {
  await page.goto("/en/iles/martinique/historique");
  await expect(
    bloc(page, "Natural disaster").getByText(/^Since \d+ \S+ \d{4} \(20 years\), no natural disaster order linked to a storm/),
  ).toBeVisible();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`le bloc de l'île tient à 360 px et respecte WCAG AA en thème ${colorScheme === "light" ? "clair" : "sombre"}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/iles/guadeloupe/historique");
    await expect(bloc(page).getByText(/^Depuis le/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    const { violations } = await new AxeBuilder({ page })
      .include('main section[aria-label="Catastrophe naturelle"]')
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations).toEqual([]);
  });
}
