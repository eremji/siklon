// @vitest-environment node
// Tests d'intégration sur un vrai Postgres en mémoire (PGlite), avec les migrations du dépôt.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { ArreteCatnat } from "../catnat/parseur";
import { baseMigree } from "../test/poolPglite";
import { lireArretesPassage, lireBilanCatnat, remplacerArretes } from "./catnat";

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
    await db.exec("delete from public.catnat_imports; delete from public.catnat_arretes; delete from public.catnat_cyclones;");
  });

  it("vaut null tant qu'aucun import n'a eu lieu", async () => {
    expect(await lireArretesPassage(db, "guadeloupe", MARIA)).toBeNull();
  });

  it("relit les arrêtés de l'île dont l'événement recoupe la période, du plus ancien JO au plus récent", async () => {
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vents, vagues, martinique, luis], liens: [] });
    const lus = await lireArretesPassage(db, "guadeloupe", MARIA);
    expect(lus?.arretes).toEqual([vagues, vents]);
  });

  it("donne l'import : fichier, date du fichier, îles couvertes et plus ancien événement", async () => {
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vents, vagues, martinique, luis], liens: [] });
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
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vagues, vents], liens: [] });
    await remplacerArretes(db, { fichier: "catnat_gaspar_2026-12-01.csv", arretes: [vents], liens: [] });
    const lus = await lireArretesPassage(db, "guadeloupe", MARIA);
    expect(lus).toMatchObject({ millesime: "2026-12-01", arretes: [vents] });
  });

  it("refuse un nom de fichier sans date", async () => {
    await expect(remplacerArretes(db, { fichier: "catnat.csv", arretes: [vagues], liens: [] })).rejects.toThrow(/catnat\.csv/);
  });

  it("garde l'ancien import si le nouveau échoue", async () => {
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vagues], liens: [] });
    await expect(
      remplacerArretes(db, { fichier: FICHIER, arretes: [{ ...vents, dateFin: "2017-09-01" }], liens: [] }),
    ).rejects.toThrow();
    expect((await lireArretesPassage(db, "guadeloupe", MARIA))?.arretes).toEqual([vagues]);
  });

  it("le rôle d'import écrit, le rôle du site lit sans pouvoir écrire", async () => {
    try {
      await db.exec("set role siklon_import");
      await remplacerArretes(db, { fichier: FICHIER, arretes: [vagues], liens: [] });
      await db.exec("set role siklon_lecture");
      expect((await lireArretesPassage(db, "guadeloupe", MARIA))?.arretes).toEqual([vagues]);
      await expect(db.query("delete from public.catnat_arretes")).rejects.toThrow(/permission denied/);
    } finally {
      await db.exec("reset role");
    }
  });
});

describe("bilan des arrêtés liés aux cyclones", () => {
  const DEPUIS = "2006-12-15";
  const liens = [
    { ileSlug: "guadeloupe", tempeteId: "AL152017", idGaspar: vagues.idGaspar },
    { ileSlug: "guadeloupe", tempeteId: "AL152017", idGaspar: vents.idGaspar },
    // Le même arrêté rapproché de deux cyclones ne compte qu'une fois.
    { ileSlug: "guadeloupe", tempeteId: "AL142017", idGaspar: vents.idGaspar },
    { ileSlug: "guadeloupe", tempeteId: "AL131995", idGaspar: luis.idGaspar },
    { ileSlug: "martinique", tempeteId: "AL152017", idGaspar: martinique.idGaspar },
  ];
  const sansCyclone: ArreteCatnat = { ...vagues, idGaspar: "INTE2400001A", dateDebut: "2024-01-02", dateFin: "2024-01-03", datePublicationJo: "2024-02-01" };

  beforeEach(async () => {
    await db.exec("delete from public.catnat_imports; delete from public.catnat_arretes; delete from public.catnat_cyclones;");
  });

  it("vaut null tant qu'aucun import n'a eu lieu", async () => {
    expect(await lireBilanCatnat(db, "guadeloupe", DEPUIS)).toBeNull();
  });

  it("compte les arrêtés distincts de l'île liés à un cyclone et publiés depuis la date donnée, avec le dernier", async () => {
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vents, vagues, martinique, luis, sansCyclone], liens });
    expect(await lireBilanCatnat(db, "guadeloupe", DEPUIS)).toEqual({
      fichier: FICHIER,
      millesime: "2026-11-02",
      iles: ["guadeloupe", "martinique"],
      premierEvenement: "1995-09-04",
      importeLe: expect.any(Date),
      nombre: 2,
      dernier: "2017-11-29",
    });
  });

  it("compte la date de publication au Journal officiel, bornes incluses", async () => {
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vents, vagues, luis], liens });
    expect(await lireBilanCatnat(db, "guadeloupe", "2017-11-29")).toMatchObject({ nombre: 1, dernier: "2017-11-29" });
    expect(await lireBilanCatnat(db, "guadeloupe", "1995-09-23")).toMatchObject({ nombre: 3, dernier: "2017-11-29" });
  });

  it("donne zéro et aucun dernier arrêté sans arrêté lié sur la période", async () => {
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vents, vagues, luis], liens });
    expect(await lireBilanCatnat(db, "guadeloupe", "2018-01-01")).toMatchObject({ nombre: 0, dernier: null });
    expect(await lireBilanCatnat(db, "saint-martin", DEPUIS)).toMatchObject({ iles: ["guadeloupe"], nombre: 0, dernier: null });
  });

  it("remplace les liens de l'import précédent, ou les garde si le nouveau échoue", async () => {
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vents, vagues], liens: liens.slice(0, 2) });
    await expect(
      remplacerArretes(db, { fichier: FICHIER, arretes: [vents], liens: [{ ...liens[0], tempeteId: "invalide" }] }),
    ).rejects.toThrow();
    expect(await lireBilanCatnat(db, "guadeloupe", DEPUIS)).toMatchObject({ nombre: 2 });
    await remplacerArretes(db, { fichier: FICHIER, arretes: [vents, vagues], liens: liens.slice(1, 2) });
    expect(await lireBilanCatnat(db, "guadeloupe", DEPUIS)).toMatchObject({ nombre: 1, dernier: "2017-11-29" });
  });

  it("le rôle d'import écrit les liens, le rôle du site les lit sans pouvoir les modifier", async () => {
    try {
      await db.exec("set role siklon_import");
      await remplacerArretes(db, { fichier: FICHIER, arretes: [vents, vagues], liens: liens.slice(0, 2) });
      await db.exec("set role siklon_lecture");
      expect(await lireBilanCatnat(db, "guadeloupe", DEPUIS)).toMatchObject({ nombre: 2 });
      await expect(db.query("delete from public.catnat_cyclones")).rejects.toThrow(/permission denied/);
    } finally {
      await db.exec("reset role");
    }
  });
});
