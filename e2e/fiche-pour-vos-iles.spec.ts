import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";
import { randomInt } from "node:crypto";

// US-27 (#200), livraison 2 : sur la fiche d'un système, « Pour vos îles » et une phrase par île dans
// son partage. Fixtures : Kyle actif (avis n° 14), la Dominique sous avertissement d'ouragan du NHC,
// vigilance orange pour les îles françaises. Comptes : base de test locale.
const url = (baseURL: string | undefined) => baseURL ?? "http://localhost:3000";

async function fixtures(page: Page, baseURL: string | undefined, ile?: string) {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
  await page.context().addCookies([
    { name: "siklon-fixture-nhc", value: "actifs", url: url(baseURL) },
    { name: "siklon-fixture-vigilance", value: "orange", url: url(baseURL) },
    ...(ile ? [{ name: "siklon-ile", value: ile, url: url(baseURL) }] : []),
  ]);
}

async function suivre(page: Page, projet: string, iles: string[]) {
  await page.goto("/compte/inscription");
  const champ = (libelle: string) => page.getByLabel(libelle, { exact: true }).filter({ visible: true });
  await champ("Adresse email").fill(`e2e-${projet}-${Date.now()}-${randomInt(1e6)}@exemple.org`);
  await champ("Mot de passe").fill("un mot de passe solide");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL("/fr/compte");
  for (const ile of iles) {
    await page.getByRole("checkbox", { name: ile, exact: true }).filter({ visible: true }).check();
  }
  await page.getByRole("button", { name: "Enregistrer mes îles" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Vos îles sont enregistrées." })).toBeVisible();
}

// Partage du téléphone simulé, à l'heure fixée deux heures après l'avis n° 14 de Kyle.
async function partageSimule(page: Page) {
  await page.clock.setFixedTime(new Date("2026-09-10T17:00:00.000Z"));
  await page.addInitScript(() => {
    const textes: string[] = [];
    Object.assign(window, { textesPartage: textes });
    Object.defineProperty(Navigator.prototype, "share", {
      configurable: true,
      value: async ({ text }: ShareData) => {
        textes.push(text ?? "");
      },
    });
  });
  return async () => {
    await page.getByRole("button", { name: "Partager cette alerte" }).filter({ visible: true }).click();
    return page.evaluate(() => (window as unknown as { textesPartage: string[] }).textesPartage);
  };
}

const bloc = (page: Page) => page.getByRole("region", { name: "Pour vos îles" }).filter({ visible: true });

test("une île choisie : la chronologie du passage de Kyle et une phrase datée dans le partage", async ({ page, baseURL }) => {
  await fixtures(page, baseURL, "guadeloupe");
  const partager = await partageSimule(page);
  await page.goto("/systemes/al112026");

  await expect(bloc(page).getByRole("heading", { level: 3, name: /Kyle (passera au plus près|s'éloigne).*Pointe-à-Pitre/ })).toBeVisible();
  await expect(bloc(page)).toContainText("Estimation Siklon · Guadeloupe");
  const { violations } = await new AxeBuilder({ page }).withRules(["color-contrast", "landmark-unique", "heading-order"]).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);

  const [texte] = await partager();
  expect(texte).toMatch(/^Partagé le 10 septembre à 13 h 00 \(heure des Antilles françaises\)\. Ouragan Kyle /);
  expect(texte).toContain(
    "Guadeloupe, vigilance orange : au plus près le 11 septembre vers 3 h, à environ 180 km de Pointe-à-Pitre (estimation Siklon).",
  );
});

test("plusieurs îles suivies : une ligne par île classée par gravité, qui ouvre sa page ; le partage suit le même ordre", async ({
  page,
  baseURL,
}, testInfo) => {
  await fixtures(page, baseURL);
  await suivre(page, testInfo.project.name, ["Guadeloupe", "Saint-Martin", "Dominique"]);
  const partager = await partageSimule(page);
  await page.goto("/systemes/al112026");

  const lignes = bloc(page).getByRole("link");
  await expect(lignes).toHaveCount(3);
  await expect(lignes.nth(0)).toContainText("Dominique · Conditions attendues : suivez les consignes des autorités de Dominique.");
  await expect(lignes.nth(1)).toContainText(/Saint-Martin · Préparez-vous\..*Marigot/);
  await expect(lignes.nth(2)).toContainText(/Guadeloupe · Préparez-vous\..*Pointe-à-Pitre/);
  await expect(bloc(page)).toContainText("ce n'est pas une équivalence officielle entre Météo-France et le NHC");
  expect((await lignes.nth(1).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const { violations } = await new AxeBuilder({ page }).withRules(["color-contrast", "landmark-unique"]).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);

  const [texte] = await partager();
  expect(texte).toMatch(/ Dominique, avertissement d'ouragan \(Hurricane Warning\) : .* Saint-Martin, vigilance orange : au plus près le 11 septembre vers 17 h, à environ 60 km de Marigot \(estimation Siklon\)\. Guadeloupe, vigilance orange : /);

  await lignes.nth(1).click();
  await expect(page).toHaveURL("/fr/iles/saint-martin");
});
