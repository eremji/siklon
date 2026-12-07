import { expect, test } from "@playwright/test";

// US-14 : la première page utile s'affiche en moins de 3 s sur une connexion 3G.
// Profil « 3G rapide » choisi le 2 décembre 2026 : 1,6 Mb/s descendant, 750 kb/s montant, 562 ms de latence.
const PROFIL_3G = {
  offline: false,
  latency: 562,
  downloadThroughput: 1_600_000 / 8,
  uploadThroughput: 750_000 / 8,
};
const BUDGET_MS = 3_000;

test.beforeEach(async ({ page, context, baseURL }, testInfo) => {
  // Mesure du build de production seulement (le serveur de développement sert du JavaScript non minifié),
  // sur un seul projet : le profil réseau est le même, la page est celle du téléphone.
  test.skip(!/\bstart\b/.test(testInfo.config.webServer?.command ?? ""), "build de production seulement");
  test.skip(testInfo.project.name !== "mobile", "mesuré sur le projet mobile");
  await page.route(/^https:\/\/tiles\.openfreemap\.org\//, (route) => route.abort());
  const url = baseURL ?? "http://localhost:3000";
  await context.addCookies([{ name: "siklon-fixture-nhc", value: "actifs", url }]);
  // Serveur déjà démarré et page déjà rendue une fois : on mesure le réseau, pas le démarrage à froid.
  // Le cache HTTP du navigateur reste vide (la requête ne passe pas par la page).
  await page.request.get("/");
});

test("la liste des systèmes actifs est visible en moins de 3 s en 3G rapide", async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", PROFIL_3G);

  const debut = Date.now();
  await page.goto("/carte", { waitUntil: "commit" });
  const systemes = page.getByRole("list", { name: "Systèmes actifs" }).filter({ visible: true });
  await expect(systemes.getByRole("listitem").first()).toBeVisible({ timeout: BUDGET_MS * 3 });
  const duree = Date.now() - debut;

  test.info().annotations.push({ type: "durée", description: `${duree} ms` });
  expect(duree).toBeLessThan(BUDGET_MS);
});
