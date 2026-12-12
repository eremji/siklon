// @vitest-environment node
// Tests d'intégration sur un vrai Postgres en mémoire (PGlite), avec les migrations du dépôt.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { MesureIle } from "../mesures/maxima";
import { baseMigree } from "../test/poolPglite";
import { type ImportMesures, lireMesures, remplacerMesures } from "./mesures";

const DEMARRAGE_PGLITE_MS = 30_000;

let db: PGlite;
beforeAll(async () => {
  db = await baseMigree();
}, DEMARRAGE_PGLITE_MS);
afterAll(async () => {
  await db.close();
});

const rafale: MesureIle = {
  ileSlug: "saint-barthelemy",
  tempeteId: "AL112017",
  grandeur: "rafale",
  valeur: 53.5,
  poste: "97123001",
  horodatage: new Date("2017-09-06T07:33:00Z"),
  heureExacte: true,
  nbReleves: 20,
  nbHeures: 36,
};
const pression: MesureIle = { ...rafale, grandeur: "pression", valeur: 917.4, poste: "97123005", heureExacte: false };
const donnees = (mesures: MesureIle[]): ImportMesures => ({
  fichiers: ["H_971_2010-2019.csv.gz", "H_972_2010-2019.csv.gz"],
  premiereAnnee: 2010,
  derniereAnnee: 2019,
  mesures,
});

describe("mesures des îles", () => {
  beforeEach(async () => {
    await db.exec("delete from public.mesures_imports; delete from public.mesures_iles;");
  });

  it("distingue « jamais importé » de « aucune mesure »", async () => {
    expect(await lireMesures(db, "guadeloupe", "AL112017")).toBeNull();
    await remplacerMesures(db, donnees([]));
    expect(await lireMesures(db, "guadeloupe", "AL112017")).toMatchObject({ mesures: [] });
  });

  it("relit les mesures d'une île et d'un cyclone, avec l'import dont elles viennent", async () => {
    await remplacerMesures(db, donnees([rafale, pression, { ...rafale, tempeteId: "AL152017" }, { ...rafale, ileSlug: "guadeloupe" }]));
    const lues = await lireMesures(db, "saint-barthelemy", "AL112017");
    expect(lues).toMatchObject({ premiereAnnee: 2010, derniereAnnee: 2019, importeLe: expect.any(Date) });
    expect(lues?.mesures).toHaveLength(2);
    expect(lues?.mesures).toEqual(expect.arrayContaining([rafale, pression]));
  });

  it("remplace tout l'import précédent", async () => {
    await remplacerMesures(db, donnees([rafale]));
    await remplacerMesures(db, { ...donnees([pression]), derniereAnnee: 2024 });
    const lues = await lireMesures(db, "saint-barthelemy", "AL112017");
    expect(lues).toMatchObject({ derniereAnnee: 2024, mesures: [pression] });
  });

  it("garde l'ancien import si le nouveau échoue", async () => {
    await remplacerMesures(db, donnees([rafale]));
    await expect(remplacerMesures(db, donnees([{ ...rafale, valeur: -4 }]))).rejects.toThrow();
    expect((await lireMesures(db, "saint-barthelemy", "AL112017"))?.mesures).toEqual([rafale]);
  });

  it("survit à un nouvel import HURDAT2, qui vide la table des tempêtes", async () => {
    await remplacerMesures(db, donnees([rafale]));
    await db.exec("delete from public.hurdat2_tempetes");
    expect((await lireMesures(db, "saint-barthelemy", "AL112017"))?.mesures).toEqual([rafale]);
  });

  it("le rôle d'import écrit, le rôle du site lit sans pouvoir écrire", async () => {
    try {
      await db.exec("set role siklon_import");
      await remplacerMesures(db, donnees([rafale]));
      await db.exec("set role siklon_lecture");
      expect((await lireMesures(db, "saint-barthelemy", "AL112017"))?.mesures).toEqual([rafale]);
      await expect(db.query("delete from public.mesures_iles")).rejects.toThrow(/permission denied/);
    } finally {
      await db.exec("reset role");
    }
  });
});
