import AxeBuilder from "@axe-core/playwright";
import { type BrowserContext, type Page, expect, test } from "@playwright/test";
import { randomInt } from "node:crypto";

// US-24 (#197) : l'onglet Accueil montre d'un coup d'œil la vigilance de l'île et sa consigne.
// Comptes : base Postgres locale de test (voir playwright.config.ts), jamais celle du site.
async function fixtures(context: BrowserContext, baseURL: string | undefined, nhc: string, vigilance: string) {
  const url = baseURL ?? "http://localhost:3000";
  await context.addCookies([
    { name: "siklon-fixture-nhc", value: nhc, url },
    { name: "siklon-fixture-vigilance", value: vigilance, url },
  ]);
}

const bloc = (page: Page, ile: string) => page.getByRole("region", { name: ile, exact: true }).filter({ visible: true });

async function choisir(page: Page, ile: string) {
  await page.getByRole("combobox", { name: "Île" }).filter({ visible: true }).selectOption({ label: ile });
  await page.getByRole("button", { name: "Afficher cette île" }).filter({ visible: true }).click();
  await expect(bloc(page, ile)).toBeVisible();
  // Au réaffichage, Next remplace le <title>, rendu sous son propre Suspense : il peut arriver après le
  // bloc, et une analyse axe faite entre-temps relève « document-title ».
  await expect(page).toHaveTitle("Siklon");
}

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
});

test("sans compte, l'île choisie est gardée sur le téléphone et son bloc mène à sa page", async ({ page, context, baseURL }) => {
  await fixtures(context, baseURL, "actifs", "orange");
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "Votre île" })).toBeVisible();

  await choisir(page, "Guadeloupe");
  await expect(page).toHaveURL("/fr");
  const cookie = (await context.cookies()).find((c) => c.name === "siklon-ile");
  expect(cookie).toMatchObject({ value: "guadeloupe", httpOnly: true, sameSite: "Lax" });
  // Mémorisée un an (décision B du 2026-12-07), à une minute près.
  expect(cookie!.expires * 1000 - Date.now()).toBeGreaterThan(364 * 24 * 3_600_000);

  await page.reload();
  const guadeloupe = bloc(page, "Guadeloupe");
  await expect(guadeloupe.getByText("Vigilance orange")).toBeVisible();
  await expect(guadeloupe.getByText("Préparez-vous.")).toBeVisible();
  await expect(guadeloupe.getByText(/^Source : Météo-France, mise à jour du .+ \(heure des Antilles françaises\)\.$/)).toBeVisible();
  await expect(guadeloupe.locator("[data-isobares]")).toHaveCount(1);
  // Des systèmes sont actifs : le passage du plus proche, dit en mots (US-25), puis le lien vers la carte.
  // L'avis de la fixture (Kyle, septembre 2026) est passé : à l'heure du serveur, Kyle s'éloigne.
  const passage = page.getByRole("region", { name: "Kyle s'éloigne de Pointe-à-Pitre." }).filter({ visible: true });
  await expect(passage.getByText("Estimation Siklon · Guadeloupe")).toBeVisible();
  await expect(passage.getByRole("listitem")).toHaveText(["MaintenantKyle s'éloigne, à plus de 300 km"]);
  await expect(passage.getByText(/^Au plus près : vendredi 11 sept\. vers 3 h · environ 180 km de Pointe-à-Pitre$/)).toBeVisible();
  await expect(passage.getByText(/^La trajectoire peut encore changer de plusieurs dizaines de kilomètres\. D'après l'avis NHC n° 14 du /)).toBeVisible();
  await expect(page.getByRole("link", { name: "Voir la carte des systèmes actifs" })).toHaveAttribute("href", "/fr/carte");

  await guadeloupe.getByRole("link", { name: "Voir la page de Guadeloupe" }).click();
  await expect(page).toHaveURL("/fr/iles/guadeloupe");
});

test("le visiteur peut changer d'île", async ({ page, context, baseURL }) => {
  await fixtures(context, baseURL, "actifs", "jaune");
  await page.goto("/");
  await choisir(page, "Guadeloupe");

  await page.getByText("Changer d'île").filter({ visible: true }).click();
  await choisir(page, "Dominique");
  await expect(bloc(page, "Guadeloupe")).toHaveCount(0);
  // Dominique n'a pas de vigilance Météo-France : le bloc suit les avertissements du NHC, sans isobares.
  await expect(bloc(page, "Dominique").getByText("Conditions attendues : suivez les consignes des autorités de Dominique.")).toBeVisible();
  await expect(bloc(page, "Dominique").locator("[data-isobares]")).toHaveCount(0);
});

test("en vigilance rouge, le bloc n'a pas d'isobares", async ({ page, context, baseURL }) => {
  await fixtures(context, baseURL, "actifs", "rouge");
  await page.goto("/");
  await choisir(page, "Martinique");
  await expect(bloc(page, "Martinique").getByText("Vigilance rouge")).toBeVisible();
  await expect(bloc(page, "Martinique").locator("[data-isobares]")).toHaveCount(0);
});

test("sans système actif : « Rien à signaler », l'heure de la vérification NHC et un conseil de saison", async ({
  page,
  context,
  baseURL,
}) => {
  await fixtures(context, baseURL, "vide", "vert");
  await page.goto("/");
  await choisir(page, "Martinique");

  const calme = page.getByRole("region", { name: "Rien à signaler" }).filter({ visible: true });
  await expect(calme.getByText("Aucun système actif dans l'Atlantique.")).toBeVisible();
  await expect(calme.getByText(/^Dernière vérification NHC : .+ \(heure des Antilles françaises\)\.$/)).toBeVisible();
  await expect(
    calme.getByText(/^(Saison cyclonique en cours : vérifiez votre kit\.|La saison reprend le 1er juin : préparez votre kit\.)$/),
  ).toBeVisible();
  await expect(calme.getByRole("link", { name: "Ma checklist" })).toHaveAttribute("href", "/fr/iles/martinique/checklist");
  await expect(page.getByRole("link", { name: "Voir la carte des systèmes actifs" })).toHaveCount(0);
});

test("avec un compte, l'accueil montre le bloc de l'île la plus grave, puis les autres îles suivies, sans choix d'île", async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  await fixtures(context, baseURL, "actifs", "orange");
  await page.goto("/compte/inscription");
  const champ = (libelle: string) => page.getByLabel(libelle, { exact: true }).filter({ visible: true });
  await champ("Adresse email").fill(`e2e-${testInfo.project.name}-${Date.now()}-${randomInt(1e6)}@exemple.org`);
  await champ("Mot de passe").fill("un mot de passe solide");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL("/fr/compte");
  for (const ile of ["Guadeloupe", "Martinique"]) {
    await page.getByRole("checkbox", { name: ile, exact: true }).filter({ visible: true }).check();
  }
  await page.getByRole("button", { name: "Enregistrer mes îles" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Vos îles sont enregistrées." })).toBeVisible();

  await page.goto("/");
  await expect(bloc(page, "Guadeloupe").getByText("Vigilance orange")).toBeVisible();
  // US-27 : même vigilance, Kyle est passé plus près de la Guadeloupe ; la Martinique suit en ligne compacte.
  const autres = page.getByRole("region", { name: /^Vos autres îles/ }).filter({ visible: true });
  await expect(autres.getByRole("link", { name: /Martinique/ })).toContainText("Vigilance orange");
  await expect(page.getByRole("heading", { level: 2, name: "Votre île" })).toHaveCount(0);
  await expect(page.getByText("Changer d'île")).toHaveCount(0);

  // Livraison 2 (décision du 2026-12-15) : sous l'île en tête, son système le plus proche puis ses
  // 2 derniers changements (historique de e2e/preparation.ts pour la Guadeloupe).
  const passage = page.getByRole("region", { name: "Kyle s'éloigne de Pointe-à-Pitre." }).filter({ visible: true });
  const fil = page.getByRole("region", { name: "Ce qui a changé · Guadeloupe" }).filter({ visible: true });
  await expect(passage).toBeVisible();
  await expect(fil.getByRole("listitem")).toHaveCount(2);
  const ordre = [bloc(page, "Guadeloupe"), passage, fil, autres];
  for (const [rang, suivant] of ordre.slice(1).entries()) {
    const element = await suivant.elementHandle();
    expect(await ordre[rang]!.evaluate((a, b) => Boolean(a.compareDocumentPosition(b!) & Node.DOCUMENT_POSITION_FOLLOWING), element)).toBe(true);
  }
  // US-14 : tout est rendu par le serveur, dans la page elle-même.
  const html = await (await page.request.get("/fr")).text();
  expect(html).toContain("Vigilance orange");
  expect(html).toContain("Au plus près : ");
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(violations).toEqual([]);
});

for (const colorScheme of ["light", "dark"] as const) {
  for (const vigilance of ["vert", "jaune", "orange", "rouge", "violet"] as const) {
    test(`l'accueil respecte WCAG AA en ${colorScheme === "light" ? "clair" : "Veilleuse"}, vigilance ${vigilance}`, async ({
      page,
      context,
      baseURL,
    }) => {
      await fixtures(context, baseURL, "vide", vigilance);
      await page.emulateMedia({ colorScheme });
      await page.goto("/");
      await choisir(page, "Guadeloupe");
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(violations).toEqual([]);
    });
  }
}

// US-25 (#198) : le passage dit en mots, sous le bloc en orange et après les gestes en rouge.
for (const colorScheme of ["light", "dark"] as const) {
  for (const vigilance of ["orange", "rouge"] as const) {
    test(`le passage en mots respecte WCAG AA en ${colorScheme === "light" ? "clair" : "Veilleuse"}, vigilance ${vigilance}`, async ({
      page,
      context,
      baseURL,
    }) => {
      await fixtures(context, baseURL, "actifs", vigilance);
      await page.emulateMedia({ colorScheme });
      await page.goto("/");
      await choisir(page, "Guadeloupe");
      await expect(page.getByRole("region", { name: "Kyle s'éloigne de Pointe-à-Pitre." }).filter({ visible: true })).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(violations).toEqual([]);
    });
  }
}
