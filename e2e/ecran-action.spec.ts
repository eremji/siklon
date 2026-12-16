import { type BrowserContext, type Page, expect, test } from "@playwright/test";
import { randomInt } from "node:crypto";

// US-26 (#199) : en vigilance rouge ou violette, l'accueil devient un écran d'action.
// Comptes : base Postgres locale de test (voir playwright.config.ts), jamais celle du site.
async function fixtures(context: BrowserContext, baseURL: string | undefined, vigilance: string) {
  const url = baseURL ?? "http://localhost:3000";
  await context.addCookies([
    { name: "siklon-fixture-nhc", value: "actifs", url },
    { name: "siklon-fixture-vigilance", value: vigilance, url },
  ]);
}

const visible = <T extends ReturnType<Page["getByRole"]>>(locator: T) => locator.filter({ visible: true });
const gestes = (page: Page) => visible(page.getByRole("list", { name: "Gestes à faire maintenant" }));

async function choisir(page: Page, ile: string) {
  await visible(page.getByRole("combobox", { name: "Île" })).selectOption({ label: ile });
  await visible(page.getByRole("button", { name: "Afficher cette île" })).click();
  await expect(visible(page.getByRole("region", { name: ile, exact: true }))).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
});

test("en vigilance violette, le visiteur voit la consigne, le délai et les 3 premiers gestes, puis la liste complète", async ({
  page,
  context,
  baseURL,
}) => {
  await fixtures(context, baseURL, "violet");
  await page.goto("/");
  await choisir(page, "Guadeloupe");

  const bloc = visible(page.getByRole("region", { name: "Guadeloupe", exact: true }));
  await expect(bloc.getByText("Menace imminente, dans 3 à 6 heures. (Préfecture de Guadeloupe)")).toBeVisible();
  await expect(bloc.locator("[data-isobares]")).toHaveCount(0);

  await expect(gestes(page).getByRole("listitem")).toHaveCount(3);
  await expect(gestes(page).getByText("Rester à l'abri, ne pas sortir")).toBeVisible();
  await expect(gestes(page).getByText("Rester à l'abri et ne sortir sous aucun prétexte : la circulation est interdite.")).toBeVisible();
  await expect(visible(page.getByText(/^Titres courts proposés par Siklon\./))).toBeVisible();

  const voirTout = visible(page.getByRole("link", { name: "Voir les 10 gestes" }));
  expect((await voirTout.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await voirTout.click();
  await expect(page).toHaveURL("/fr/iles/guadeloupe/checklist");
  await expect(visible(page.getByText("Se méfier du calme de l'œil", { exact: true }))).toBeVisible();
});

test("l'écran d'action ne montre pas le résumé de la saison (US-18)", async ({ page, context, baseURL }) => {
  await fixtures(context, baseURL, "rouge");
  await page.goto("/");
  await choisir(page, "Guadeloupe");
  await expect(gestes(page)).toBeVisible();
  await expect(visible(page.getByRole("link", { name: /^Saison 2026/ }))).toHaveCount(0);
});

test("connecté, on coche un geste au clavier depuis l'accueil et on le retrouve coché dans la checklist", async (
  { page, context, baseURL },
  testInfo,
) => {
  await fixtures(context, baseURL, "rouge");
  await page.goto("/compte/inscription");
  const champ = (libelle: string) => visible(page.getByLabel(libelle, { exact: true }));
  await champ("Adresse email").fill(`e2e-action-${testInfo.project.name}-${Date.now()}-${randomInt(1e6)}@exemple.org`);
  await champ("Mot de passe").fill("un mot de passe solide");
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL("/fr/compte");

  await page.goto("/");
  await choisir(page, "Guadeloupe");
  const abri = gestes(page).getByRole("checkbox", { name: "Rejoindre un abri sûr" });
  await expect(abri).toHaveAccessibleDescription("Rejoindre son logement ou un abri sûr avec sa famille, y rester et ne plus se déplacer.");
  const tuile = gestes(page).locator("label", { has: page.getByRole("checkbox", { name: "Rejoindre un abri sûr" }) });
  expect((await tuile.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  await abri.focus();
  await Promise.all([page.waitForResponse((reponse) => reponse.request().method() === "POST"), page.keyboard.press("Space")]);
  await expect(abri).toBeChecked();

  await page.goto("/iles/guadeloupe/checklist");
  await expect(visible(page.getByRole("checkbox", { name: "Rejoindre un abri sûr" }))).toBeChecked();
});

test("en vigilance orange, l'accueil n'est pas un écran d'action", async ({ page, context, baseURL }) => {
  await fixtures(context, baseURL, "orange");
  await page.goto("/");
  await choisir(page, "Guadeloupe");
  await expect(page.getByRole("list", { name: "Gestes à faire maintenant" })).toHaveCount(0);
});
