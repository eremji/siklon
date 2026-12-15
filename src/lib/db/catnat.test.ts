// @vitest-environment node
// Tests d'intégration sur un vrai Postgres en mémoire (PGlite), avec les migrations du dépôt.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ArreteCatnat } from "../catnat/parseur";
import { baseMigree } from "../test/poolPglite";
import { lireArretesPassage, remplacerArretes } from "./catnat";

const DEMARRAGE_PGLITE_MS = 30_000;

let db: PGlite;
beforeAll(async () => {
  db = await baseMigree();
}, DEMARRAGE_PGLITE_MS);
afterAll(async () => {
  await db.close();
});

const vagues: ArreteCatnat = {
  idGaspar: "INTE1726504A",
  codeCommune: "97120",
  commune: "Pointe-à-Pitre",
  ileSlug: "guadeloupe",
  type: "CMV",
  dateDebut: "2017-09-18",
  dateFin: "2017-09-19",
  dateSignature: "2017-09-22",
  datePublicationJo: "2017-09-24",
};
const vents: ArreteCatnat = {
  ...vagues,
  idGaspar: "INTE1730632A",
  codeCommune: "97105",
  commune: "Basse-Terre",
  type: "VCY",
  dateDebut: "2017-09-19",
  dateSignature: "2017-11-28",
  datePublicationJo: "2017-11-29",
};
const martinique: ArreteCatnat = { ...vagues, codeCommune: "97209", commune: "Fort-de-France", ileSlug: "martinique" };
const luis: ArreteCatnat = {
  ...vagues,
  idGaspar: "INTE9500510A",
  type: "ICB",
  dateDebut: "1995-09-04",
  dateFin: "1995-09-07",
  dateSignature: "1995-09-19",
  datePublicationJo: "1995-09-23",
};
const FICHIER = "catnat_gaspar_2026-11-02.csv";
const MARIA = { debut: "2017-09-17", fin: "2017-09-19" };

describe("arrêtés de catastrophe naturelle", () => {
  beforeEach(async () => {
    await db.exec("delete from public.catnat_imports; delete from public.catnat_arretes;");
  });

  it("vaut null tant qu'aucun import n'a eu lieu", async () => {
    expect(await lireArretesPassage(db, "guadeloupe", MARIA)).toBeNull();
  });

  it("relit les arrêtés de l'île dont l'événement recoupe la période, du plus ancien JO au plus récent", async () => {
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vents, vagues, martinique, luis] });
    const lus = await lireArretesPassage(db, "guadeloupe", MARIA);
    expect(lus?.arretes).toEqual([vagues, vents]);
  });

  it("donne l'import : fichier, date du fichier, îles couvertes et plus ancien événement", async () => {
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vents, vagues, martinique, luis] });
    const lus = await lireArretesPassage(db, "saint-martin", MARIA);
    expect(lus).toEqual({
      fichier: FICHIER,
      millesime: "2026-11-02",
      iles: ["guadeloupe", "martinique"],
      premierEvenement: "1995-09-04",
      importeLe: expect.any(Date),
      arretes: [],
    });
  });

  it("remplace tout l'import précédent", async () => {
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vagues, vents] });
    await remplacerArretes(db, { fichier: "catnat_gaspar_2026-12-01.csv", arretes: [vents] });
    const lus = await lireArretesPassage(db, "guadeloupe", MARIA);
    expect(lus).toMatchObject({ millesime: "2026-12-01", arretes: [vents] });
  });

  it("refuse un nom de fichier sans date", async () => {
    await expect(remplacerArretes(db, { fichier: "catnat.csv", arretes: [vagues] })).rejects.toThrow(/catnat\.csv/);
  });

  it("garde l'ancien import si le nouveau échoue", async () => {
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vagues] });
    await expect(
      remplacerArretes(db, { fichier: FICHIER, arretes: [{ ...vents, dateFin: "2017-09-01" }] }),
    ).rejects.toThrow();
    expect((await lireArretesPassage(db, "guadeloupe", MARIA))?.arretes).toEqual([vagues]);
  });

  it("le rôle d'import écrit, le rôle du site lit sans pouvoir écrire", async () => {
    try {
      await db.exec("set role siklon_import");
      await remplacerArretes(db, { fichier: FICHIER, arretes: [vagues] });
      await db.exec("set role siklon_lecture");
      expect((await lireArretesPassage(db, "guadeloupe", MARIA))?.arretes).toEqual([vagues]);
      await expect(db.query("delete from public.catnat_arretes")).rejects.toThrow(/permission denied/);
    } finally {
      await db.exec("reset role");
    }
  });
});
