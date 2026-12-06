import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Chronologie des alertes d'un système (US-09). Les périodes de Kyle (fixture « actifs ») sont ajoutées
// par e2e/preparation.ts avant tout test : la lecture est en cache une minute, et d'autres fichiers
// ouvrent la même fiche.
test.beforeEach(async ({ page, context, baseURL }) => {
  await page.route(/^https:\/\/tiles\.openfreemap\.org\//, (route) => route.abort());
  await context.addCookies([{ name: "siklon-fixture-nhc", value: "actifs", url: baseURL ?? "http://localhost:3000" }]);
});

test("la fiche du système montre la chronologie de ses alertes, île par île, avec la durée de chaque niveau", async ({ page }) => {
  await page.goto("/fr/systemes/al112026");

  const chronologie = page.getByRole("region", { name: "Chronologie des alertes" });
  await expect(chronologie.getByText("les alertes antérieures ne sont pas couvertes", { exact: false })).toBeVisible();

  const guadeloupe = chronologie.getByRole("list", { name: "Guadeloupe" }).getByRole("listitem");
  const [jaune, orange] = [guadeloupe.nth(0), guadeloupe.nth(1)];
  await expect(jaune).toContainText("Vigilance jaune");
  await expect(jaune).toContainText("Du 4 décembre à 00 h 00 au 4 décembre à 06 h 00");
  await expect(jaune).toContainText("Durée : 6 h");
  await expect(jaune).toContainText("Source : vigilance Météo-France");
  await expect(orange).toContainText("Depuis le 4 décembre à 06 h 00, en cours");

  // Île sans vigilance Météo-France : seule l'alerte NHC la plus grave à chaque instant.
  const dominique = chronologie.getByRole("list", { name: "Dominique" }).getByRole("listitem");
  await expect(dominique).toHaveCount(3);
  await expect(dominique.nth(0)).toContainText("Veille de tempête tropicale (Tropical Storm Watch)");
  await expect(dominique.nth(0)).toContainText("Durée : 3 h");
  await expect(dominique.nth(1)).toContainText("Veille d'ouragan (Hurricane Watch)");
  await expect(dominique.nth(1)).toContainText("Durée : 6 h");
  await expect(dominique.nth(2)).toContainText("Veille de tempête tropicale (Tropical Storm Watch)");
  await expect(dominique.nth(2)).toContainText("Durée : 3 h");

  await expect(chronologie.getByText(/Historique lu le .+ \(heure des Antilles françaises\)/)).toBeVisible();
});

test("la chronologie est lisible en anglais", async ({ page }) => {
  await page.goto("/en/systemes/al112026");

  const chronologie = page.getByRole("region", { name: "Alert timeline" });
  await expect(chronologie.getByRole("list", { name: "Dominica" }).getByRole("listitem").nth(1)).toContainText("Hurricane Watch");
  await expect(chronologie.getByText("Recorded by Siklon since 4 December 2026: earlier alerts are not covered.")).toBeVisible();
});

for (const theme of ["light", "dark"] as const) {
  test(`la chronologie respecte le contraste AA en thème ${theme === "light" ? "clair" : "sombre"}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/fr/systemes/al112026");
    await expect(page.getByRole("list", { name: "Guadeloupe" })).toBeVisible();

    const resultats = await new AxeBuilder({ page }).include(`section[aria-labelledby="titre-chronologie"]`).analyze();
    expect(resultats.violations).toEqual([]);
  });
}
