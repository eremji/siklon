import AxeBuilder from "@axe-core/playwright";
import { type BrowserContext, expect, type Page, test } from "@playwright/test";

// US-29 (#202), livraison 2 : l'onglet Alertes, le fil complet de ce qui a changé et ses filtres.
// L'historique vient de e2e/preparation.ts : Dominique en veille de tempête tropicale recouvrant une
// veille d'ouragan, le 4 décembre 2026, rattachées à Kyle (al112026, actif dans la fixture « actifs »).
async function ile(context: BrowserContext, baseURL: string | undefined, slug?: string) {
  const url = baseURL ?? "http://localhost:3000";
  await context.addCookies([
    ...(slug ? [{ name: "siklon-ile", value: slug, url }] : []),
    { name: "siklon-fixture-nhc", value: "actifs", url },
    { name: "siklon-fixture-vigilance", value: "orange", url },
  ]);
}

const principal = (page: Page) => page.getByRole("main").filter({ visible: true });
const lignes = (page: Page) => principal(page).getByRole("list", { name: "Changements" }).getByRole("listitem");

test("l'onglet Alertes montre tout le fil de l'île choisie, du plus récent au plus ancien", async ({ page, context, baseURL }) => {
  await ile(context, baseURL, "dominique");
  await page.goto("/fr");

  const onglet = page.getByRole("navigation", { name: "Navigation principale" }).filter({ visible: true }).getByRole("link", { name: "Alertes" });
  await onglet.click();
  await expect(page).toHaveURL("/fr/alertes");
  await expect(onglet).toHaveAttribute("aria-current", "page");
  await expect(principal(page).getByRole("heading", { level: 1, name: "Alertes" })).toBeVisible();
  await expect(lignes(page)).toHaveText([
    /^Dominique : fin de la veille de tempête tropicale .*NHC · 4 décembre à 09 h 00$/,
    /^Dominique : fin de la veille d'ouragan .*NHC · 4 décembre à 06 h 00$/,
    /^Dominique : veille d'ouragan .*NHC · 4 décembre à 00 h 00$/,
    /^Dominique : veille de tempête tropicale .*NHC · 3 décembre à 21 h 00$/,
  ]);
  await expect(principal(page)).toContainText("Heures : heure des Antilles françaises.");
});

test("filtrer par système, puis revenir à tout le fil", async ({ page, context, baseURL }) => {
  await ile(context, baseURL, "dominique");
  await page.goto("/fr/alertes");

  const filtres = principal(page).getByRole("navigation", { name: "Filtrer le fil" });
  await expect(filtres.getByRole("link", { name: "Tout" })).toHaveAttribute("aria-current", "true");
  await filtres.getByRole("link", { name: /Kyle/ }).click();
  await expect(page).toHaveURL("/fr/alertes?systeme=al112026");
  await expect(filtres.getByRole("link", { name: /Kyle/ })).toHaveAttribute("aria-current", "true");
  await expect(lignes(page)).toHaveCount(4);

  await filtres.getByRole("link", { name: "Tout" }).click();
  await expect(page).toHaveURL("/fr/alertes");
});

test("une ligne NHC ouvre la fiche du système", async ({ page, context, baseURL }) => {
  await ile(context, baseURL, "dominique");
  await page.goto("/fr/alertes");

  await lignes(page).first().getByRole("link").click();
  await expect(page).toHaveURL("/fr/systemes/al112026");
});

test("depuis l'accueil, « Tout le fil » mène à l'onglet Alertes", async ({ page, context, baseURL }) => {
  await ile(context, baseURL, "guadeloupe");
  await page.goto("/fr");

  await principal(page).getByRole("link", { name: "Tout le fil" }).click();
  await expect(page).toHaveURL("/fr/alertes");
  await expect(lignes(page).first()).toHaveText("Guadeloupe en vigilance orangeMétéo-France · 4 décembre à 06 h 00");
});

test("le fil montre les changements de catégorie du NHC et les estimations Siklon, qui ouvrent la fiche du système", async ({
  page,
  context,
  baseURL,
}) => {
  await ile(context, baseURL, "guadeloupe");
  await page.goto("/fr/alertes?systeme=al112026");

  await expect(lignes(page)).toHaveText([
    "Guadeloupe en vigilance orangeMétéo-France · 4 décembre à 06 h 00",
    "Guadeloupe en vigilance jauneMétéo-France · 4 décembre à 00 h 00",
    "Guadeloupe : Kyle devient ouragan de catégorie 1 (avis n° 13)NHC · 3 décembre à 17 h 00",
    "Guadeloupe : Kyle devrait passer à moins de 300 km (avis NHC n° 12)Estimation Siklon · 3 décembre à 11 h 00",
  ]);
  await lignes(page).last().getByRole("link").click();
  await expect(page).toHaveURL("/fr/systemes/al112026");
});

test("sans île choisie : invite à la choisir sur l'accueil", async ({ page, context, baseURL }) => {
  await ile(context, baseURL);
  await page.goto("/fr/alertes");

  await expect(principal(page)).toContainText("Choisissez votre île sur l'accueil pour suivre ce qui change pour elle.");
  await principal(page).getByRole("link", { name: "Choisir mon île" }).click();
  await expect(page).toHaveURL("/fr");
});

test("en anglais", async ({ page, context, baseURL }) => {
  await ile(context, baseURL, "guadeloupe");
  await page.goto("/en/alertes");

  await expect(principal(page).getByRole("heading", { level: 1, name: "Alerts" })).toBeVisible();
  await expect(principal(page).getByRole("list", { name: "Changes" }).getByRole("listitem").first()).toHaveText(
    "Guadeloupe: orange vigilanceMétéo-France · 4 December at 6:00 am",
  );
});

for (const theme of ["light", "dark"] as const) {
  test(`l'onglet respecte le contraste AA en thème ${theme === "light" ? "clair" : "sombre"}`, async ({ page, context, baseURL }) => {
    await ile(context, baseURL, "dominique");
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/fr/alertes?systeme=al112026");
    await expect(lignes(page)).toHaveCount(4);

    const resultats = await new AxeBuilder({ page }).include("main").analyze();
    expect(resultats.violations).toEqual([]);
  });
}

// Décision du porteur (2026-12-16, #206) : l'ancienne page alerte redirige vers l'onglet, qui montre aussi
// le fil d'une île non suivie, avec sa pastille choisie en dernier ; les îles suivies ne changent pas.
test("l'ancienne page alerte d'une île non suivie ouvre son fil dans l'onglet Alertes", async ({ page, context, baseURL }) => {
  await ile(context, baseURL, "guadeloupe");
  await page.goto("/fr/iles/dominique/alerte");

  await expect(page).toHaveURL("/fr/alertes?ile=dominique");
  const filtres = principal(page).getByRole("navigation", { name: "Filtrer le fil" });
  await expect(filtres.getByRole("link")).toHaveText(["Tout", "Guadeloupe", "Dominique", /Kyle/]);
  await expect(filtres.getByRole("link", { name: "Dominique" })).toHaveAttribute("aria-current", "true");
  await expect(principal(page).getByText("Vous ne suivez pas la Dominique.")).toBeVisible();
  await expect(lignes(page)).toHaveCount(4);

  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations).toEqual([]);
});

test("sans compte ni île choisie, le fil d'une île demandée s'affiche quand même", async ({ page, context, baseURL }) => {
  await ile(context, baseURL);
  await page.goto("/en/alertes?ile=dominique");

  const filtres = principal(page).getByRole("navigation", { name: "Filter the feed" });
  await expect(filtres.getByRole("link", { name: "Dominica" })).toHaveAttribute("aria-current", "true");
  await expect(principal(page).getByText("You don't follow Dominica.")).toBeVisible();
  await expect(principal(page).getByRole("list", { name: "Changes" }).getByRole("listitem")).toHaveCount(4);
});
