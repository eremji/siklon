// @vitest-environment node
// Événements des systèmes pour chaque île (US-29), sur la base migrée, avec le rôle de la vérification.
import type { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { baseMigree } from "../test/poolPglite";
import { type EvenementSysteme, ajouterEvenements, lireDerniersEvenements, lireEvenementsDesIles } from "./evenementsSystemes";

const DEMARRAGE_PGLITE_MS = 30_000;

let db: PGlite;

beforeEach(async () => {
  db = await baseMigree();
  await db.exec("set role siklon_comptes");
}, DEMARRAGE_PGLITE_MS);

afterEach(async () => {
  await db.close();
});

const evenement = (ile: string, sorte: EvenementSysteme["sorte"], stade: string, avisNumero: string, heure: string): EvenementSysteme => ({
  ile,
  systemeId: "al112026",
  nom: "Kyle",
  sorte,
  stade,
  avisNumero,
  heure,
});

const ENTREE = evenement("guadeloupe", "entree-rayon", "TS", "12", "2026-09-10T09:00:00.000Z");
const CATEGORIE = evenement("guadeloupe", "categorie", "HU1", "14", "2026-09-11T09:00:00.000Z");

describe("événements des systèmes", () => {
  it("ajoute des événements et les relit par île, du plus ancien au plus récent", async () => {
    await ajouterEvenements(db, [CATEGORIE, ENTREE, evenement("martinique", "entree-rayon", "TS", "12", "2026-09-10T09:00:00.000Z")]);

    expect(await lireEvenementsDesIles(db, ["guadeloupe"])).toEqual([ENTREE, CATEGORIE]);
    expect(await lireEvenementsDesIles(db, [])).toEqual([]);
  });

  it("deux vérifications simultanées n'enregistrent qu'une fois le même événement", async () => {
    await ajouterEvenements(db, [ENTREE]);
    await ajouterEvenements(db, [ENTREE]);

    expect(await lireEvenementsDesIles(db, ["guadeloupe"])).toEqual([ENTREE]);
  });

  it("le dernier événement de chaque système pour une île", async () => {
    await ajouterEvenements(db, [ENTREE, CATEGORIE, { ...ENTREE, systemeId: "al122026" }]);

    expect(await lireDerniersEvenements(db, "guadeloupe")).toEqual(
      expect.arrayContaining([CATEGORIE, { ...ENTREE, systemeId: "al122026" }]),
    );
    expect(await lireDerniersEvenements(db, "guadeloupe")).toHaveLength(2);
    expect(await lireDerniersEvenements(db, "martinique")).toEqual([]);
  });

  it("le dernier est le dernier enregistré, même si son avis est plus ancien (positions en retard sur le flux)", async () => {
    const sortie = evenement("guadeloupe", "sortie-rayon", "HU1", "13", "2026-09-11T03:00:00.000Z");
    await ajouterEvenements(db, [ENTREE, CATEGORIE, sortie]);

    expect(await lireDerniersEvenements(db, "guadeloupe")).toEqual([sortie]);
  });
});
