import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// US-12 : la mention « ne remplace pas les consignes officielles » est visible sur chaque page.
const MENTIONS = {
  fr: "Siklon ne remplace pas les consignes officielles. Suivez les autorités locales.",
  en: "Siklon does not replace official instructions. Follow local authorities.",
};

// Toutes les pages, vues sans compte (une page réservée au compte mène alors à la connexion).
// La fiche d'une tempête vient de la fixture HURDAT2 importée dans la base de test.
const PAGES = [
  "",
  "/historique",
  "/historique/AL122005",
  "/iles",
  "/iles/guadeloupe",
  "/iles/guadeloupe/alerte",
  "/iles/guadeloupe/checklist",
  "/iles/guadeloupe/historique",
  "/systemes/al112026",
  "/compte",
  "/compte/connexion",
  "/compte/inscription",
  "/compte/mot-de-passe-oublie",
  "/compte/nouveau-mot-de-passe",
  "/compte/confirmer",
  "/compte/supprime",
  "/compte/ecran-accueil",
  "/confidentialite",
];

// Les tests n'appellent pas le réseau : les tuiles du fond de carte sont refusées.
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/tiles\.openfreemap\.org\//, (route) => route.abort());
});

for (const langue of ["fr", "en"] as const) {
  test(`la mention officielle est visible sur chaque page (${langue})`, async ({ page }) => {
    for (const adresse of PAGES) {
      await page.goto(`/${langue}${adresse}`);
      // La page introuvable porte aussi la mention : vérifier d'abord qu'on est bien sur la page visée.
      await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true }).first()).toBeVisible();
      await expect(page.getByRole("heading", { level: 1, name: /Page introuvable|Page not found/ })).toHaveCount(0);
      // Next.js garde la page précédente cachée dans le DOM : seule la visible compte.
      await expect(
        page.getByText(MENTIONS[langue]).filter({ visible: true }).first(),
        `mention absente de /${langue}${adresse}`,
      ).toBeVisible();
    }
  });
}

// Une adresse inconnue, ou une île qui n'existe pas (notFound() de la page, qui garde son titre).
for (const { adresse, langue, titre, onglet } of [
  { adresse: "/fr/page-qui-n-existe-pas", langue: "fr", titre: "Page introuvable", onglet: "Page introuvable · Siklon" },
  { adresse: "/en/no/such/page", langue: "en", titre: "Page not found", onglet: "Page not found · Siklon" },
  { adresse: "/fr/iles/atlantide", langue: "fr", titre: "Page introuvable", onglet: "Île introuvable · Siklon" },
] as const) {
  test(`${adresse} mène à une page introuvable qui porte la mention`, async ({ page }) => {
    await page.goto(adresse);

    await expect(page.getByRole("heading", { level: 1, name: titre })).toBeVisible();
    await expect(page.getByText(MENTIONS[langue])).toBeVisible();
    await expect(page).toHaveTitle(onglet);
    await expect(page.locator("html")).toHaveAttribute("lang", langue);
  });
}

test("une adresse inconnue sans langue passe dans la langue du visiteur, avec un statut 404", async ({ page }) => {
  const reponse = await page.goto("/page-qui-n-existe-pas");

  await expect(page).toHaveURL("/fr/page-qui-n-existe-pas");
  expect(reponse!.status()).toBe(404);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`la page introuvable respecte WCAG AA en thème ${colorScheme === "light" ? "clair" : "sombre"}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/fr/page-qui-n-existe-pas");
    await expect(page.getByRole("heading", { level: 1, name: "Page introuvable" })).toBeVisible();

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations).toEqual([]);
  });
}
