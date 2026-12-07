import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Refonte G (#196) : polices, thème Auto / Clair / Veilleuse (termine l'US-16, #16). DESIGN.md.
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/tiles\.openfreemap\.org\//, (route) => route.abort());
});

const fond = (page: import("@playwright/test").Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test("les titres sont en Bricolage Grotesque, le texte en Atkinson Hyperlegible Next", async ({ page }) => {
  await page.goto("/iles");
  const titre = page.getByRole("heading", { level: 1 });
  await expect(titre).toHaveCSS("font-family", /Bricolage Grotesque/);
  await expect(page.locator("main p").first()).toHaveCSS("font-family", /Atkinson Hyperlegible Next/);
});

test("le thème suit le téléphone : Veilleuse en noir pur quand il est en sombre", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/iles");
  expect(await fond(page)).toBe("rgb(0, 0, 0)");
  await page.emulateMedia({ colorScheme: "light" });
  expect(await fond(page)).toBe("rgb(246, 243, 236)");
});

test("le bouton de la page Compte force la Veilleuse, et le choix est conservé", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/compte");
  const groupe = page.getByRole("group", { name: "Thème" });
  await expect(groupe.getByRole("button", { name: "Auto" })).toHaveAttribute("aria-pressed", "true");

  await groupe.getByRole("button", { name: "Veilleuse" }).click();
  await expect(groupe.getByRole("button", { name: "Veilleuse" })).toHaveAttribute("aria-pressed", "true");
  expect(await fond(page)).toBe("rgb(0, 0, 0)");
  await expect(page.locator('meta[name="theme-color"]').first()).toHaveAttribute("content", "#000000");

  // Autre page, puis rechargement : toujours en Veilleuse, dès le premier affichage.
  await page.goto("/iles");
  expect(await fond(page)).toBe("rgb(0, 0, 0)");
  await page.reload();
  expect(await fond(page)).toBe("rgb(0, 0, 0)");

  // Clair l'emporte sur un téléphone en sombre ; Auto rend la main au téléphone.
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/compte");
  await groupe.getByRole("button", { name: "Clair" }).click();
  expect(await fond(page)).toBe("rgb(246, 243, 236)");
  await groupe.getByRole("button", { name: "Auto" }).click();
  expect(await fond(page)).toBe("rgb(0, 0, 0)");
});

test("le bouton de thème offre des zones tactiles d'au moins 44 px", async ({ page }) => {
  await page.goto("/compte");
  for (const bouton of await page.getByRole("group", { name: "Thème" }).getByRole("button").all()) {
    const boite = await bouton.boundingBox();
    expect(boite?.height).toBeGreaterThanOrEqual(44);
    expect(boite?.width).toBeGreaterThanOrEqual(44);
  }
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`le bouton de thème respecte WCAG AA en thème ${colorScheme === "light" ? "clair" : "Veilleuse"}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/compte");
    await expect(page.getByRole("group", { name: "Thème" })).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .include("[aria-labelledby='titre-theme']")
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations).toEqual([]);
  });
}
