import { type BrowserContext, expect, test } from "@playwright/test";

// US-14 : carte simplifiée en SVG quand la carte interactive ne peut pas se charger.
// Les tests n'appellent pas le réseau : les tuiles du fond de carte sont refusées.
test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/tiles\.openfreemap\.org\//, (route) => route.abort());
});

async function fixtureNhc(context: BrowserContext, baseURL: string | undefined, nom: string) {
  await context.addCookies([{ name: "siklon-fixture-nhc", value: nom, url: baseURL ?? "http://localhost:3000" }]);
}

test("sans WebGL, la carte simplifiée remplace la carte interactive", async ({ page, context, baseURL }) => {
  // Téléphone sans WebGL : MapLibre ne peut pas créer sa carte.
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...options: unknown[]) {
      return /webgl/.test(type) ? null : getContext.call(this, type, ...(options as []));
    } as typeof getContext;
  });
  await fixtureNhc(context, baseURL, "actifs");
  await page.goto("/carte");

  const region = page.getByRole("region", { name: "Carte des systèmes actifs" });
  const carte = region.getByRole("img", { name: "Carte simplifiée des systèmes actifs" });
  await expect(carte).toBeVisible({ timeout: 15_000 });
  await expect(carte.getByText("Kyle")).toBeVisible();
  // Les noms sans place libre (ici la Guadeloupe, sous Kyle) sont omis ; la Jamaïque a la sienne.
  await expect(carte.getByText("Jamaïque")).toBeVisible();
  await expect(region.getByRole("status")).toContainText("voici une carte simplifiée");
});

test("avec l'économiseur de données, la carte simplifiée s'affiche sans télécharger MapLibre", async ({
  page,
  context,
  baseURL,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true, effectiveType: "4g" } });
  });
  const workers: string[] = [];
  page.on("request", (requete) => {
    if (/maplibre-gl-worker/.test(requete.url())) workers.push(requete.url());
  });
  await fixtureNhc(context, baseURL, "actifs");
  await page.goto("/carte");

  const region = page.getByRole("region", { name: "Carte des systèmes actifs" });
  await expect(region.getByRole("img", { name: "Carte simplifiée des systèmes actifs" })).toBeVisible();
  await expect(region.getByRole("status")).toHaveText(
    "Connexion lente ou économiseur de données : voici une carte simplifiée, plus légère.",
  );
  await expect(region.locator(".maplibregl-map")).toHaveCount(0);
  await page.waitForLoadState("load");
  expect(workers).toEqual([]);
});

// US-23 : les côtes, découpées sur le serveur. Début du fichier complet des côtes (cotes-atlantique.json).
const EMPREINTE_COTES = "[-81.33,24.65],[-81.42,24.73]";

test("la carte simplifiée dessine les côtes avec le jeton des terres, sans envoyer le fichier des côtes", async ({
  page,
  context,
  baseURL,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true, effectiveType: "4g" } });
  });
  const corps: Promise<string>[] = [];
  page.on("response", (reponse) => {
    if (["document", "script", "fetch"].includes(reponse.request().resourceType())) {
      corps.push(reponse.text().catch(() => ""));
    }
  });
  await fixtureNhc(context, baseURL, "actifs");
  await page.goto("/carte");

  const carte = page
    .getByRole("region", { name: "Carte des systèmes actifs" })
    .getByRole("img", { name: "Carte simplifiée des systèmes actifs" });
  const terres = carte.locator("path[data-terres]");
  await expect(terres).toBeVisible();
  // Jeton --map-land de DESIGN.md : #6B7470 en clair, #6A7376 en Veilleuse.
  await expect(terres).toHaveCSS("fill", "rgb(107, 116, 112)");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(terres).toHaveCSS("fill", "rgb(106, 115, 118)");

  await page.waitForLoadState("load");
  const textes = await Promise.all(corps);
  expect(textes.length).toBeGreaterThan(0);
  expect(textes.filter((texte) => texte.includes(EMPREINTE_COTES))).toEqual([]);
});
