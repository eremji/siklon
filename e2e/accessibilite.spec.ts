import { type BrowserContext, type Locator, type Page, expect, test } from "@playwright/test";
import { randomInt } from "node:crypto";
import { lienRecu } from "./emails";

// US-15 : zones tactiles, lien d'évitement, parcours au clavier et taille du texte.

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
async function carteAvecCredits(page: Page, region = "Carte des systèmes actifs") {
  const carte = page.getByRole("region", { name: region }).locator(".maplibregl-map");
  // Sans carte graphique, Chromium de test met plusieurs secondes à dessiner la carte (#53).
  await expect(carte).toHaveAttribute("aria-busy", "false", { timeout: 15_000 });
  const bouton = carte.locator(".maplibregl-ctrl-attrib-button");
  await expect(bouton).toBeVisible();
  return { carte, bouton };
}

test("le bouton d'attribution de la carte offre une zone tactile d'au moins 44 px", async ({ page }) => {
  await page.goto("/fr/carte");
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
  ["/fr/carte", "Aller au contenu"],
  ["/fr/iles", "Aller au contenu"],
  ["/fr/iles/guadeloupe", "Aller au contenu"],
  ["/fr/systemes/al112026", "Aller au contenu"],
  ["/fr/historique", "Aller au contenu"],
  ["/fr/compte/connexion", "Aller au contenu"],
  ["/fr/confidentialite", "Aller au contenu"],
  ["/en", "Skip to content"],
  ["/en/iles/guadeloupe", "Skip to content"],
  // Page introuvable (US-12) : adresse inconnue, ou île inconnue.
  ["/fr/page-inconnue", "Aller au contenu"],
  ["/fr/iles/atlantide", "Aller au contenu"],
  ["/en/unknown-page", "Skip to content"],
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
        document.activeElement!.closest("nav") !== null,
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
      // Un groupe de boutons radio ne compte qu'un arrêt : le bouton coché, sinon le premier.
      .filter((element) => {
        if (!(element instanceof HTMLInputElement) || element.type !== "radio") return true;
        const groupe = [...document.querySelectorAll<HTMLInputElement>("input[type=radio]")].filter(
          (radio) => radio.name === element.name && radio.form === element.form,
        );
        return element === (groupe.find((radio) => radio.checked) ?? groupe[0]);
      })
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
 * L'ordre est aussi celui de la lecture à l'écran : aucun arrêt n'est au-dessus du précédent.
 */
async function parcourirAuClavier(page: Page) {
  // React ne met un bloc arrivé par le flux à sa place qu'après un court délai, parfois après
  // l'événement « load » : relevée avant, la liste manque ce bloc, ou garde les nœuds du contenu de
  // secours qu'il remplace. `template#B:…` marque l'emplacement d'un bloc encore en attente.
  await expect(page.locator('template[id^="B:"]')).toHaveCount(0);
  const liste = await attendus(page);
  const atteints: string[] = [];
  const invisibles: string[] = [];
  const masques: string[] = [];
  const remontees: string[] = [];
  let hautPrecedent = 0;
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
        // Position dans la page ; la barre, fixée à l'écran, n'en a pas.
        position: barre.contains(element) ? null : { haut: a.top + scrollY, bas: a.bottom + scrollY },
      };
    });
    if (!arret) break;
    const nom = arret.rang === undefined ? arret.balise : liste[Number(arret.rang)];
    atteints.push(nom);
    if (arret.masque) masques.push(nom);
    if (arret.position) {
      if (arret.position.bas <= hautPrecedent) remontees.push(nom);
      hautPrecedent = arret.position.haut;
    }
    if (!(await focusVisible(page))) invisibles.push(nom);
  }
  expect(atteints).toEqual(liste);
  expect(invisibles, "arrêts sans focus visible").toEqual([]);
  expect(masques, "arrêts sous la barre de navigation").toEqual([]);
  expect(remontees, "arrêts au-dessus du précédent").toEqual([]);
}

test("l'accueil se parcourt au clavier, carte et crédits compris", async ({ page }) => {
  await page.goto("/fr/carte");
  await carteAvecCredits(page);

  await parcourirAuClavier(page);
});

test("la page d'une île se parcourt au clavier", async ({ page }) => {
  await page.goto("/fr/iles/guadeloupe");
  await expect(page.getByRole("list", { name: "Systèmes qui menacent Guadeloupe" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Partager" })).toBeVisible();

  await parcourirAuClavier(page);
});

test("la fiche d'un système se parcourt au clavier, carte et crédits compris", async ({ page }) => {
  await page.goto("/fr/systemes/al112026");
  await expect(page.getByRole("heading", { level: 1, name: "Kyle" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Partager" })).toBeVisible();
  // #206 : la fiche a sa carte, dont les commandes s'ajoutent au parcours une fois chargée.
  await carteAvecCredits(page, "Carte de Kyle");

  await parcourirAuClavier(page);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`en thème ${colorScheme === "light" ? "clair" : "Veilleuse"}, le focus de la carte et de ses crédits est entouré d'un contour entier, aux couleurs des jetons`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/fr/carte");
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

/** Tabule jusqu'à l'élément visé, comme un visiteur sans souris. */
async function tabulerJusqua(page: Page, cible: Locator) {
  await expect(cible).toBeVisible();
  for (let appui = 0; appui < 100; appui++) {
    await page.keyboard.press("Tab");
    if (await cible.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Hors du parcours au clavier : ${cible}`);
}

async function fixtureVigilance(context: BrowserContext, baseURL: string | undefined, nom: string) {
  await context.addCookies([{ name: "siklon-fixture-vigilance", value: nom, url: baseURL ?? "http://localhost:3000" }]);
}

// Next.js garde la page précédente cachée dans le DOM : on ne cherche que les éléments visibles.
const champ = (page: Page, libelle: string) => page.getByLabel(libelle, { exact: true }).filter({ visible: true });
const bouton = (page: Page, nom: string) => page.getByRole("button", { name: nom, exact: true }).filter({ visible: true });
const titre = (page: Page, niveau: number, nom: string | RegExp) =>
  page.getByRole("heading", { level: niveau, name: nom }).filter({ visible: true });

const MOT_DE_PASSE = "un mot de passe solide";

/** Nouveau compte, session ouverte. Une adresse IP par test : voir la limitation dans compte.spec.ts. */
async function creerCompte(page: Page, projet: string) {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
  const email = `e2e-clavier-${projet}-${Date.now()}-${randomInt(1e6)}@exemple.org`;
  await page.goto("/fr/compte/inscription");
  await champ(page, "Adresse email").fill(email);
  await champ(page, "Mot de passe").fill(MOT_DE_PASSE);
  await bouton(page, "Créer mon compte").click();
  await expect(page).toHaveURL("/fr/compte");
  return email;
}

/** Suit le lien reçu par email, puis revient à la page Compte, adresse confirmée. */
async function confirmerAdresse(page: Page, email: string) {
  let lien: string | null = null;
  await expect.poll(async () => (lien = await lienRecu(email, "Confirmez votre adresse email"))).not.toBeNull();
  await page.goto(lien ?? "");
  await bouton(page, "Confirmer mon adresse").click();
  await expect(page.getByRole("status").filter({ hasText: "Votre adresse est confirmée." })).toBeVisible();
  await page.goto("/fr/compte");
  await expect(titre(page, 2, "Alertes par e-mail")).toBeVisible();
}

test("la page introuvable se parcourt au clavier", async ({ page }) => {
  await page.goto("/fr/page-inconnue");
  await expect(titre(page, 1, /introuvable/i)).toBeVisible();

  await parcourirAuClavier(page);
});

test.describe("page Compte", () => {
  test("le visiteur la parcourt au clavier et choisit son thème", async ({ page }) => {
    await page.goto("/fr/compte");
    await expect(page.getByRole("link", { name: "Se connecter" })).toBeVisible();

    await parcourirAuClavier(page);

    await page.goto("/fr/compte");
    const veilleuse = bouton(page, "Veilleuse");
    await tabulerJusqua(page, veilleuse);
    await page.keyboard.press("Space");
    await expect(veilleuse).toHaveAttribute("aria-pressed", "true");
    await expect(veilleuse).toBeFocused();
  });

  for (const adresse of ["/fr/compte/connexion", "/fr/compte/inscription", "/fr/compte/mot-de-passe-oublie"]) {
    test(`${adresse} se parcourt au clavier`, async ({ page }) => {
      await page.goto(adresse);
      await expect(page.getByRole("main").locator("form button[type=submit]").filter({ visible: true }).first()).toBeVisible();

      await parcourirAuClavier(page);
    });
  }

  test("un compte se crée au clavier seul", async ({ page }, testInfo) => {
    await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}` });
    await page.goto("/fr/compte/inscription");

    await tabulerJusqua(page, champ(page, "Adresse email"));
    await page.keyboard.type(`e2e-clavier-${testInfo.project.name}-${Date.now()}-${randomInt(1e6)}@exemple.org`);
    await page.keyboard.press("Tab");
    await page.keyboard.type(MOT_DE_PASSE);
    // Langue des messages : un seul arrêt, puis les flèches.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("radio", { name: "Français" })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("radio", { name: "English" })).toBeChecked();
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("radio", { name: "Français" })).toBeChecked();
    await page.keyboard.press("Tab");
    await expect(bouton(page, "Créer mon compte")).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL("/fr/compte");
  });

  test("le compte non confirmé se parcourt au clavier", async ({ page }, testInfo) => {
    await creerCompte(page, testInfo.project.name);
    await page.goto("/fr/compte");
    await expect(titre(page, 2, "Mes îles")).toBeVisible();

    await parcourirAuClavier(page);
  });

  test("le compte confirmé se parcourt au clavier, alertes comprises", async ({ page }, testInfo) => {
    await confirmerAdresse(page, await creerCompte(page, testInfo.project.name));
    await expect(page.getByText("Vérification de cet appareil…")).toHaveCount(0);

    await parcourirAuClavier(page);
  });

  test("les îles suivies s'enregistrent au clavier, sans perdre sa place", async ({ page }, testInfo) => {
    await creerCompte(page, testInfo.project.name);
    await page.goto("/fr/compte");

    const guadeloupe = page.getByRole("checkbox", { name: "Guadeloupe" });
    await tabulerJusqua(page, guadeloupe);
    await page.keyboard.press("Space");
    const enregistrer = bouton(page, "Enregistrer mes îles");
    await tabulerJusqua(page, enregistrer);
    await page.keyboard.press("Enter");

    await expect(page.getByRole("status").filter({ visible: true }).first()).not.toBeEmpty();
    await expect(guadeloupe).toBeChecked();
    await expect(enregistrer).toBeFocused();
  });
});

test.describe("checklist", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await fixtureVigilance(context, baseURL, "orange");
  });

  test("le visiteur la parcourt au clavier et déplie une liste", async ({ page }) => {
    await page.goto("/fr/iles/guadeloupe/checklist");
    await expect(titre(page, 3, "Vigilance orange : préparez-vous")).toBeVisible();

    await parcourirAuClavier(page);

    await page.goto("/fr/iles/guadeloupe/checklist");
    const repli = page.locator("summary").filter({ hasText: "Avant la saison cyclonique", visible: true });
    await tabulerJusqua(page, repli);
    await page.keyboard.press("Enter");
    await expect(page.getByText(/^Eau potable : 3 litres/).filter({ visible: true })).toBeVisible();
    await expect(repli).toBeFocused();
  });

  test("le compte la parcourt au clavier", async ({ page }, testInfo) => {
    await creerCompte(page, testInfo.project.name);
    await page.goto("/fr/iles/guadeloupe/checklist");
    await expect(champ(page, "Ajouter un élément")).toBeVisible();

    await parcourirAuClavier(page);
  });

  test("le compte coche, ajoute, supprime et masque au clavier, sans repartir du haut", async ({ page }, testInfo) => {
    await creerCompte(page, testInfo.project.name);
    await page.goto("/fr/iles/guadeloupe/checklist");

    const carburant = page.getByRole("checkbox", { name: "Faire le plein" }).filter({ visible: true });
    await tabulerJusqua(page, carburant);
    await page.keyboard.press("Space");
    await expect(carburant).toBeChecked();
    await expect(carburant).toBeFocused();

    const saisie = champ(page, "Ajouter un élément");
    await tabulerJusqua(page, saisie);
    await page.keyboard.type("Piles pour la radio");
    await page.keyboard.press("Tab");
    const ajouter = bouton(page, "Ajouter");
    await expect(ajouter).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("checkbox", { name: "Piles pour la radio" }).filter({ visible: true })).toBeVisible();
    await expect(ajouter).toBeFocused();

    // L'élément supprimé disparaît : la tabulation reprend à cet endroit.
    await page.goto("/fr/iles/guadeloupe/checklist");
    await tabulerJusqua(page, bouton(page, "Supprimer : Piles pour la radio"));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("checkbox", { name: "Piles pour la radio" })).toHaveCount(0);
    await page.keyboard.press("Tab");
    await expect(saisie).toBeFocused();

    const masquer = bouton(page, "Masquer : Faire le plein");
    await page.goto("/fr/iles/guadeloupe/checklist");
    await tabulerJusqua(page, masquer);
    await page.keyboard.press("Enter");
    await expect(masquer).toHaveCount(0);
    await page.keyboard.press("Tab");
    // Ni retour au début de la page, ni lien d'évitement : on continue dans la liste.
    await expect(page.locator("#contenu :focus")).toHaveCount(1);
  });
});

for (const [adresse, repere] of [
  ["/fr/iles/guadeloupe/checklist", "Consulter la vigilance sur le site de Météo-France"],
  ["/fr/iles/dominique/checklist", "Dominique : menaces en cours"],
]) {
  test(`le bandeau d'alerte de ${adresse} se parcourt au clavier`, async ({ page, context, baseURL }) => {
    await fixtureVigilance(context, baseURL, "orange");
    await page.goto(adresse);
    await expect(page.getByRole("link", { name: repere }).filter({ visible: true })).toBeVisible();

    await parcourirAuClavier(page);
  });
}

test.describe("historique", () => {
  const resultats = (page: Page) => titre(page, 2, /^\d+ cyclones?$/);

  test("la liste des îles se parcourt au clavier", async ({ page }) => {
    await page.goto("/fr/historique");
    await expect(page.getByRole("link", { name: "Guadeloupe" })).toBeVisible();

    await parcourirAuClavier(page);
  });

  test("l'historique d'une île se parcourt au clavier, puis la fiche d'un cyclone", async ({ page }) => {
    // Deux parcours d'une page longue : la base complète a plus de cyclones que la fixture.
    test.slow();
    await page.goto("/fr/iles/guadeloupe/historique");
    await expect(resultats(page)).toBeVisible();

    await parcourirAuClavier(page);

    const premier = page.getByRole("main").locator('a[href*="/historique/AL"]').first();
    await page.goto((await premier.getAttribute("href"))!);
    await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
    const repli = page.locator("summary").filter({ visible: true });
    await expect(repli).toBeVisible();

    await parcourirAuClavier(page);

    // Le tableau des points, replié, s'ouvre au clavier ; sa zone défilante est l'arrêt suivant.
    await page.reload();
    await tabulerJusqua(page, repli);
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("region", { name: /^Points de la trajectoire/ }).filter({ visible: true })).toBeFocused();
  });

  test("les filtres se règlent et s'envoient au clavier", async ({ page }) => {
    await page.goto("/fr/iles/guadeloupe/historique");
    await expect(resultats(page)).toBeVisible();

    await tabulerJusqua(page, page.getByLabel("Intensité minimale"));
    // Les premières lettres d'une option la choisissent, sans ouvrir la liste.
    await page.keyboard.type("Ouragan");
    await page.keyboard.press("Tab");
    await page.keyboard.type("1980");
    await page.keyboard.press("Tab");
    await page.keyboard.type("1999");
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL(/categorie=1&de=1980&a=1999/);
  });
});

// DESIGN.md, « Typographie » : le corps du texte ne descend jamais sous 16 px ; 14 px pour le texte
// secondaire, 12 à 13 px pour les mentions, légendes et onglets. Une phrase entière en petit n'est
// admise que pour dire d'où viennent les données, ou pour la mention officielle.
const PHRASES_SECONDAIRES = [
  /^Source ?:/,
  /^Siklon ne remplace pas les consignes officielles/,
  /^La trajectoire peut encore changer/,
  // US-25 : la petite ligne qui garde l'heure et la distance exactes du passage au plus près.
  /^Au plus près : /,
  /^(Historique lu|Avis n°|Trajectoire et cône)/,
  // Fiche d'un système en G (#206) : l'avis NHC, son heure et son ancienneté sous le titre.
  /^Avis NHC n° \d+ · /,
  /cyclones? passés? à moins de \d+ km/,
  /^Saison officielle :/,
  /Veilleuse : noir pur/,
  /^Suit la langue choisie/,
];
const LONGUEUR_PHRASE = 35;
const TAILLES_SECONDAIRES = [12, 13, 14];

async function textesTropPetits(page: Page) {
  const petits = await page.evaluate(() => {
    const releves: { px: number; phrase: string; champ: boolean }[] = [];
    const ajouter = (element: Element, texte: string, champ: boolean) => {
      if (element.closest("script, style, svg, option") || !element.checkVisibility({ visibilityProperty: true })) return;
      const px = parseFloat(getComputedStyle(element).fontSize);
      if (px < 16) releves.push({ px, phrase: texte.replace(/\s+/g, " ").trim(), champ });
    };
    const marcheur = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let noeud = marcheur.nextNode(); noeud; noeud = marcheur.nextNode()) {
      const element = noeud.parentElement!;
      if (noeud.textContent!.trim()) ajouter(element, (element.closest("p") ?? element).textContent!, false);
    }
    for (const element of document.querySelectorAll("input:not([type=hidden], [type=checkbox], [type=radio]), select, textarea"))
      ajouter(element, element.outerHTML.slice(0, 80), true);
    ajouter(document.body, "corps de la page", true);
    return releves;
  });
  return petits
    .filter(
      ({ px, phrase, champ }) =>
        champ ||
        !TAILLES_SECONDAIRES.includes(px) ||
        (phrase.length >= LONGUEUR_PHRASE && !PHRASES_SECONDAIRES.some((admise) => admise.test(phrase))),
    )
    .map(({ px, phrase }) => `${px} px : ${phrase}`);
}

test.describe("taille du texte", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await fixtureVigilance(context, baseURL, "orange");
  });

  for (const adresse of [
    "/fr",
    "/fr/iles",
    "/fr/iles/guadeloupe",
    "/fr/iles/dominique",
    "/fr/iles/dominique/checklist",
    "/fr/iles/guadeloupe/checklist",
    "/fr/iles/guadeloupe/historique",
    "/fr/systemes/al112026",
    "/fr/historique",
    "/fr/compte",
    "/fr/compte/connexion",
    "/fr/compte/inscription",
    "/fr/compte/mot-de-passe-oublie",
    "/fr/compte/ecran-accueil",
    "/fr/confidentialite",
    "/fr/page-inconnue",
  ]) {
    test(`${adresse} : le texte courant fait au moins 16 px`, async ({ page }) => {
      await page.goto(adresse);
      await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true }).or(page.getByRole("img", { name: "Siklon" })).first()).toBeVisible();
      await expect(page.locator("[aria-busy=true]").filter({ visible: true })).toHaveCount(0, { timeout: 15_000 });
      await page.waitForLoadState("networkidle");

      expect(await textesTropPetits(page)).toEqual([]);
    });
  }

  test("le compte connecté et sa checklist gardent le texte courant à 16 px", async ({ page }, testInfo) => {
    await confirmerAdresse(page, await creerCompte(page, testInfo.project.name));
    await expect(page.getByText("Vérification de cet appareil…")).toHaveCount(0);
    expect(await textesTropPetits(page)).toEqual([]);

    await page.goto("/fr/iles/guadeloupe/checklist");
    await expect(champ(page, "Ajouter un élément")).toBeVisible();
    expect(await textesTropPetits(page)).toEqual([]);
  });
});
