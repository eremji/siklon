import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";
import { randomInt } from "node:crypto";

// US-27 (#200) : plusieurs îles suivies, classées de la plus menacée à la moins menacée (échelle Siklon).
// Fixtures : Kyle actif, la Dominique sous avertissement d'ouragan du NHC. Comptes : base de test locale.
const url = (baseURL: string | undefined) => baseURL ?? "http://localhost:3000";

async function fixtures(page: Page, baseURL: string | undefined, vigilance: string) {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
  await page.context().addCookies([
    { name: "siklon-fixture-nhc", value: "actifs", url: url(baseURL) },
    { name: "siklon-fixture-vigilance", value: vigilance, url: url(baseURL) },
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

const bloc = (page: Page, ile: string) => page.getByRole("region", { name: ile, exact: true }).filter({ visible: true });
const autres = (page: Page) => page.getByRole("region", { name: /^Vos autres îles/ }).filter({ visible: true });

test("l'avertissement d'ouragan passe avant la vigilance orange ; la ligne de l'autre île ouvre sa page", async ({ page, baseURL }, testInfo) => {
  await fixtures(page, baseURL, "orange");
  await suivre(page, testInfo.project.name, ["Guadeloupe", "Dominique"]);
  await page.goto("/");

  await expect(bloc(page, "Dominique")).toBeVisible();
  await expect(bloc(page, "Guadeloupe")).toHaveCount(0);
  const ligne = autres(page).getByRole("link", { name: /Guadeloupe/ });
  await expect(ligne).toContainText("Vigilance orange");
  await expect(ligne).toContainText("Guadeloupe · Préparez-vous.");
  await expect(ligne).toContainText(/Kyle (passera au plus près|s'éloigne).*Pointe-à-Pitre/);
  await expect(autres(page)).toContainText("ce n'est pas une équivalence officielle entre Météo-France et le NHC");
  expect((await ligne.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  const { violations: liste } = await new AxeBuilder({ page }).withRules(["color-contrast", "landmark-unique"]).analyze();
  expect(liste.map(({ id }) => id)).toEqual([]);

  await ligne.click();
  await expect(page).toHaveURL("/fr/iles/guadeloupe");
});

test("en vigilance rouge, l'écran d'action ; la Dominique renvoie aux consignes de ses autorités", async ({ page, baseURL }, testInfo) => {
  await fixtures(page, baseURL, "rouge");
  await suivre(page, testInfo.project.name, ["Dominique", "Guadeloupe"]);
  await page.goto("/");

  await expect(bloc(page, "Guadeloupe")).toBeVisible();
  await expect(page.getByRole("list", { name: "Gestes à faire maintenant" }).filter({ visible: true })).toBeVisible();
  const ligne = autres(page).getByRole("link", { name: /Dominique/ });
  await expect(ligne).toContainText("Avertissement d'ouragan");
  await expect(ligne).toContainText("Conditions attendues : suivez les consignes des autorités de Dominique.");
});
