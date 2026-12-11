import { expect, test } from "@playwright/test";

// US-32 (#223) : la confidentialité et le choix de langue sont en haut à droite de chaque page.

test.beforeEach(async ({ page }) => {
  // Les tests n'appellent pas le réseau : les tuiles du fond de carte sont refusées.
  await page.route(/^https:\/\/tiles\.openfreemap\.org\//, (route) => route.abort());
});

const PAGES = {
  fr: { confidentialite: "Confidentialité", langue: "English", drapeau: "royaume-uni" },
  en: { confidentialite: "Privacy", langue: "Français", drapeau: "france" },
} as const;

for (const langue of ["fr", "en"] as const) {
  const textes = PAGES[langue];
  for (const chemin of ["", "/carte", "/iles/guadeloupe", "/compte"]) {
    test(`en ${langue}, la page ${chemin || "/"} montre confidentialité puis langue en haut à droite`, async ({ page }) => {
      await page.goto(`/${langue}${chemin}`);
      const entete = page.getByRole("banner");
      const confidentialite = entete.getByRole("link", { name: textes.confidentialite, exact: true });
      const bascule = entete.getByRole("link", { name: textes.langue, exact: true });
      await expect(bascule).toBeVisible();

      const largeur = page.viewportSize()!.width;
      const boiteConfidentialite = (await confidentialite.boundingBox())!;
      const boiteLangue = (await bascule.boundingBox())!;
      // En haut de la page, la langue à l'extrême droite.
      expect(boiteLangue.y).toBeLessThan(40);
      expect(boiteConfidentialite.y).toBeLessThan(40);
      expect(boiteLangue.x).toBeGreaterThan(boiteConfidentialite.x + boiteConfidentialite.width - 1);
      expect(boiteLangue.x + boiteLangue.width).toBeGreaterThan(largeur / 2);
      for (const boite of [boiteConfidentialite, boiteLangue]) {
        expect(boite.height).toBeGreaterThanOrEqual(44);
        expect(boite.width).toBeGreaterThanOrEqual(44);
      }
      // Le drapeau accompagne le nom de la langue, jamais seul.
      await expect(bascule.locator(`svg[data-drapeau="${textes.drapeau}"]`)).toBeVisible();
      await expect(bascule).toHaveText(textes.langue);
      // Plus de doublon en bas de page.
      await expect(page.getByRole("contentinfo")).toHaveCount(0);
    });
  }

  test(`en ${langue}, sur la page de confidentialité, le lien de l'en-tête est la page en cours`, async ({ page }) => {
    await page.goto(`/${langue}/confidentialite`);
    await expect(
      page.getByRole("banner").getByRole("link", { name: textes.confidentialite, exact: true }),
    ).toHaveAttribute("aria-current", "page");
  });
}

test("en Veilleuse, le drapeau garde un liseré qui le détache du noir", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/fr");
  const cadre = page.getByRole("banner").getByRole("link", { name: "English" }).locator("svg[data-drapeau]");
  const contour = await cadre.evaluate((svg) => getComputedStyle(svg).outlineStyle);
  expect(contour).toBe("solid");
});
