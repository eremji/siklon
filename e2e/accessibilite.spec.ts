import { type BrowserContext, type Page, expect, test } from "@playwright/test";

// US-15 : zones tactiles, lien d'évitement et parcours au clavier.

// Les tests n'appellent pas le réseau. Le fond de carte est remplacé par une description locale,
// sans tuiles, qui garde les crédits : sans eux, MapLibre masque son bouton d'attribution.
const FOND_DE_CARTE = {
  tilejson: "3.0.0",
  tiles: ["https://tiles.openfreemap.org/planet/test/{z}/{x}/{y}.pbf"],
  attribution:
    '<a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openmaptiles.org/">© OpenMapTiles</a>',
};

test.beforeEach(async ({ context, baseURL }) => {
  await context.route(/^https:\/\/tiles\.openfreemap\.org\//, (route) =>
    new URL(route.request().url()).pathname === "/planet"
      ? route.fulfill({ json: FOND_DE_CARTE, headers: { "access-control-allow-origin": "*" } })
      : route.abort(),
  );
  await fixtureNhc(context, baseURL, "actifs");
});

// Choisit la fixture NHC lue par le serveur (voir src/lib/nhc/source.ts).
async function fixtureNhc(context: BrowserContext, baseURL: string | undefined, nom: string) {
  await context.addCookies([{ name: "siklon-fixture-nhc", value: nom, url: baseURL ?? "http://localhost:3000" }]);
}

/** Carte dessinée et crédits reçus : le bouton d'attribution est affiché. */
async function carteAvecCredits(page: Page) {
  const carte = page.getByRole("region", { name: "Carte des systèmes actifs" }).locator(".maplibregl-map");
  // Sans carte graphique, Chromium de test met plusieurs secondes à dessiner la carte (#53).
  await expect(carte).toHaveAttribute("aria-busy", "false", { timeout: 15_000 });
  const bouton = carte.locator(".maplibregl-ctrl-attrib-button");
  await expect(bouton).toBeVisible();
  return { carte, bouton };
}

test("le bouton d'attribution de la carte offre une zone tactile d'au moins 44 px", async ({ page }) => {
  await page.goto("/fr");
  const { carte, bouton } = await carteAvecCredits(page);
  await bouton.scrollIntoViewIfNeeded();

  const boite = (await bouton.boundingBox())!;
  expect(boite.width).toBeGreaterThanOrEqual(44);
  expect(boite.height).toBeGreaterThanOrEqual(44);

  // La zone entière répond au doigt, sans être rognée par le cadre de la carte.
  const touches = await bouton.evaluate((element) => {
    const { left, right, top, bottom, width, height } = element.getBoundingClientRect();
    const points = [
      [left + 1, top + height / 2],
      [right - 1, top + height / 2],
      [left + width / 2, top + 1],
      [left + width / 2, bottom - 1],
    ];
    return points.map(([x, y]) => document.elementFromPoint(x, y) === element);
  });
  expect(touches).toEqual([true, true, true, true]);

  const cadre = (await carte.boundingBox())!;
  expect(boite.x + boite.width).toBeLessThanOrEqual(cadre.x + cadre.width);
  expect(boite.y + boite.height).toBeLessThanOrEqual(cadre.y + cadre.height);
});

for (const [adresse, libelle] of [
  ["/fr", "Aller au contenu"],
  ["/fr/iles", "Aller au contenu"],
  ["/fr/iles/guadeloupe", "Aller au contenu"],
  ["/fr/systemes/al112026", "Aller au contenu"],
  ["/fr/historique", "Aller au contenu"],
  ["/fr/compte/connexion", "Aller au contenu"],
  ["/fr/confidentialite", "Aller au contenu"],
  ["/en", "Skip to content"],
  ["/en/iles/guadeloupe", "Skip to content"],
]) {
  test(`${adresse} : le premier arrêt du clavier est « ${libelle} », visible, et il passe au contenu`, async ({
    page,
  }) => {
    await page.goto(adresse);
    const lien = page.getByRole("link", { name: libelle });
    // Hors du champ tant qu'il n'a pas le focus.
    await expect(lien).not.toBeInViewport();

    await page.keyboard.press("Tab");
    await expect(lien).toBeFocused();
    await expect(lien).toBeInViewport({ ratio: 1 });
    const boite = (await lien.boundingBox())!;
    expect(boite.height).toBeGreaterThanOrEqual(44);

    await page.keyboard.press("Enter");
    await expect(page.locator("#contenu")).toBeFocused();
    // L'arrêt suivant est dans le contenu : l'en-tête et ses liens sont passés.
    await page.keyboard.press("Tab");
    const dansLeContenu = await page.evaluate(
      () =>
        document.getElementById("contenu")!.contains(document.activeElement) ||
        document.activeElement!.closest("footer, nav") !== null,
    );
    expect(dansLeContenu).toBe(true);
  });
}

/** Éléments que la tabulation doit atteindre, dans l'ordre du document. */
async function attendus(page: Page) {
  return page.evaluate(() => {
    const SELECTEUR = "a[href], button, input, select, textarea, summary, [tabindex]";
    return [...document.querySelectorAll<HTMLElement>(SELECTEUR)]
      .filter(
        (element) =>
          element.tabIndex >= 0 &&
          !element.matches(":disabled, input[type=hidden]") &&
          element.closest("[inert]") === null &&
          element.checkVisibility({ visibilityProperty: true }),
      )
      .map((element, rang) => {
        element.dataset.arret = String(rang);
        const nom = element.getAttribute("aria-label") ?? element.textContent?.trim() ?? "";
        return `${element.tagName.toLowerCase()} « ${nom.slice(0, 60)} »`;
      });
  });
}

/** Le halo ou le contour de focus se voit : l'image change quand l'élément perd le focus. */
async function focusVisible(page: Page) {
  const element = await page.evaluateHandle(() => document.activeElement as HTMLElement);
  const boite = (await element.boundingBox())!;
  const { width, height } = page.viewportSize()!;
  const x = Math.max(0, boite.x - 6);
  const y = Math.max(0, boite.y - 6);
  const clip = {
    x,
    y,
    width: Math.min(width, boite.x + boite.width + 6) - x,
    height: Math.min(height, boite.y + boite.height + 6) - y,
  };
  const avec = await page.screenshot({ clip, animations: "disabled" });
  await element.evaluate((noeud) => noeud.blur());
  const sans = await page.screenshot({ clip, animations: "disabled" });
  await element.evaluate((noeud) => noeud.focus({ preventScroll: true }));
  return !avec.equals(sans);
}

/**
 * Parcourt la page avec Tab jusqu'à en sortir. Chaque élément attendu est atteint une fois, dans
 * l'ordre du document (pas de piège), avec un focus visible et sans passer sous la barre flottante.
 */
async function parcourirAuClavier(page: Page) {
  const liste = await attendus(page);
  const atteints: string[] = [];
  const invisibles: string[] = [];
  const masques: string[] = [];
  for (let appui = 0; appui <= liste.length; appui++) {
    await page.keyboard.press("Tab");
    const arret = await page.evaluate(() => {
      const element = document.activeElement as HTMLElement | null;
      if (!element || element === document.body) return null;
      const barre = document.querySelector("body > nav")!;
      const a = element.getBoundingClientRect();
      const b = barre.getBoundingClientRect();
      return {
        rang: element.dataset.arret,
        balise: element.outerHTML.slice(0, 120),
        masque: !barre.contains(element) && a.bottom > b.top && a.top < b.bottom && a.right > b.left && a.left < b.right,
      };
    });
    if (!arret) break;
    const nom = arret.rang === undefined ? arret.balise : liste[Number(arret.rang)];
    atteints.push(nom);
    if (arret.masque) masques.push(nom);
    if (!(await focusVisible(page))) invisibles.push(nom);
  }
  expect(atteints).toEqual(liste);
  expect(invisibles, "arrêts sans focus visible").toEqual([]);
  expect(masques, "arrêts sous la barre de navigation").toEqual([]);
}

test("l'accueil se parcourt au clavier, carte et crédits compris", async ({ page }) => {
  await page.goto("/fr");
  await carteAvecCredits(page);

  await parcourirAuClavier(page);
});

test("la page d'une île se parcourt au clavier", async ({ page }) => {
  await page.goto("/fr/iles/guadeloupe");
  await expect(page.getByRole("list", { name: "Systèmes qui menacent Guadeloupe" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Partager" })).toBeVisible();

  await parcourirAuClavier(page);
});

test("la fiche d'un système se parcourt au clavier", async ({ page }) => {
  await page.goto("/fr/systemes/al112026");
  await expect(page.getByRole("heading", { level: 1, name: "Kyle" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Partager" })).toBeVisible();

  await parcourirAuClavier(page);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`en thème ${colorScheme === "light" ? "clair" : "Veilleuse"}, le focus de la carte et de ses crédits est entouré d'un contour entier, aux couleurs des jetons`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/fr");
    const { carte, bouton } = await carteAvecCredits(page);
    const texte = colorScheme === "light" ? "rgb(18, 24, 27)" : "rgb(238, 240, 236)";

    // Le contour de la zone de dessin serait rogné par le cadre : c'est le cadre qui est entouré.
    await page.getByRole("link", { name: "Thirteen" }).focus();
    await page.keyboard.press("Tab");
    await expect(carte.locator("canvas")).toBeFocused();
    await expect(carte).toHaveCSS("outline-style", "solid");
    await expect(carte).toHaveCSS("outline-width", "2px");
    await expect(carte).toHaveCSS("outline-color", texte);

    await page.keyboard.press("Tab");
    await expect(bouton).toBeFocused();
    await expect(carte).toHaveCSS("outline-style", "none");
    // Halo de la couleur des surfaces sous un trait --text : lisible sur la mer comme sur la terre.
    await expect(bouton).toHaveCSS("box-shadow", new RegExp(texte.replace(/[()]/g, "\\$&")));
  });
}
