// @vitest-environment node
// Droits des rôles de l'API Supabase (#80) : Siklon ne passe jamais par cette API, donc anon et
// authenticated ne doivent avoir aucun droit dans `public`, même si une RLS venait à manquer.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { baseMigree } from "../test/poolPglite";
import { remplacerArretes } from "./catnat";
import { remplacerHistorique } from "./historique";

// Démarrer PGlite et appliquer les migrations prend plusieurs secondes quand les fichiers tournent en parallèle.
const DEMARRAGE_PGLITE_MS = 30_000;

// Ce que Supabase met en place sur tout projet neuf : les rôles de l'API, et tous les droits
// par défaut sur ce que le rôle des migrations crée dans `public`.
const SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

// Droits accordés à anon ou authenticated sur les tables, séquences et fonctions de `public`.
const DROITS_PUBLICS = `
  select objet, role, droit from (
    select c.relname as objet, a.grantee, a.privilege_type as droit
      from pg_class c join pg_namespace n on n.oid = c.relnamespace, aclexplode(c.relacl) a
      where n.nspname = 'public'
    union all
    select p.proname, a.grantee, a.privilege_type
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace, aclexplode(p.proacl) a
      where n.nspname = 'public'
  ) d join (select oid, rolname as role from pg_roles where rolname in ('anon', 'authenticated')) r on r.oid = d.grantee
  order by objet, role, droit
`;

let db: PGlite;

beforeAll(async () => {
  db = await baseMigree(SUPABASE);
}, DEMARRAGE_PGLITE_MS);

afterAll(async () => {
  await db.close();
});

const enTantQue = async <T>(role: string, action: () => Promise<T>): Promise<T> => {
  await db.exec(`set role ${role}`);
  try {
    return await action();
  } finally {
    await db.exec("reset role");
  }
};

describe("droits des rôles de l'API Supabase", () => {
  it("anon et authenticated n'ont aucun droit sur les tables et séquences existantes", async () => {
    expect((await db.query(DROITS_PUBLICS)).rows).toEqual([]);
  });

  it("une table, une séquence ou une fonction créée plus tard ne leur donne aucun droit", async () => {
    await db.exec(`
      create table public.essai_futur (id bigint generated always as identity primary key);
      create function public.essai_futur_f() returns integer language sql as 'select 1';
    `);
    try {
      expect((await db.query(DROITS_PUBLICS)).rows).toEqual([]);
    } finally {
      await db.exec("drop function public.essai_futur_f(); drop table public.essai_futur;");
    }
  });

  it("anon ne lit ni l'historique ni les comptes", async () => {
    for (const table of ["hurdat2_tempetes", "utilisateurs", "comptes_lies"]) {
      await expect(enTantQue("anon", () => db.query(`select 1 from public.${table}`))).rejects.toThrow(
        /permission denied/,
      );
    }
  });

  it.each(["abonnements_push", "preferences_alertes"])("seul siklon_comptes accède à %s (US-07)", async (table) => {
    for (const role of ["anon", "authenticated", "siklon_lecture", "siklon_import"]) {
      await expect(enTantQue(role, () => db.query(`select 1 from public.${table}`))).rejects.toThrow(/permission denied/);
    }
    await expect(enTantQue("siklon_comptes", () => db.query(`select 1 from public.${table}`))).resolves.toBeDefined();
  });

  it.each(["checklist_elements", "checklist_elements_perso"])("seul siklon_comptes accède à la table %s (US-08)", async (table) => {
    for (const role of ["anon", "authenticated", "siklon_lecture", "siklon_import"]) {
      await expect(enTantQue(role, () => db.query(`select 1 from public.${table}`))).rejects.toThrow(/permission denied/);
    }
    await expect(enTantQue("siklon_comptes", () => db.query(`select 1 from public.${table}`))).resolves.toBeDefined();
  });

  describe("événements des systèmes (US-29)", () => {
    const AJOUT = `insert into public.evenements_systemes (ile, systeme_id, nom, sorte, stade, avis_numero, heure)
      values ('guadeloupe', 'al112026', 'Kyle', 'categorie', 'HU1', '15', now())`;

    it("siklon_comptes ajoute et lit des événements, sans jamais les modifier ni les supprimer", async () => {
      await expect(enTantQue("siklon_comptes", () => db.query(AJOUT))).resolves.toBeDefined();
      await expect(enTantQue("siklon_comptes", () => db.query("select 1 from public.evenements_systemes"))).resolves.toBeDefined();
      for (const requete of ["update public.evenements_systemes set stade = 'TS'", "delete from public.evenements_systemes"]) {
        await expect(enTantQue("siklon_comptes", () => db.query(requete))).rejects.toThrow(/permission denied/);
      }
    });

    it("siklon_lecture les lit seulement", async () => {
      await expect(enTantQue("siklon_lecture", () => db.query("select 1 from public.evenements_systemes"))).resolves.toBeDefined();
      for (const requete of [AJOUT, "update public.evenements_systemes set stade = 'TS'", "delete from public.evenements_systemes"]) {
        await expect(enTantQue("siklon_lecture", () => db.query(requete))).rejects.toThrow(/permission denied/);
      }
    });

    it.each(["anon", "authenticated", "siklon_import"])("%s n'y accède pas", async (role) => {
      await expect(enTantQue(role, () => db.query("select 1 from public.evenements_systemes"))).rejects.toThrow(/permission denied/);
    });
  });

  describe("historique des alertes (US-09)", () => {
    const AJOUT = `insert into public.historique_alertes (ile, source, niveau, debut)
      values ('guadeloupe', 'meteo-france', 'jaune', now())`;

    it("siklon_comptes ouvre et clôt des périodes, sans jamais les supprimer", async () => {
      await expect(enTantQue("siklon_comptes", () => db.query(AJOUT))).resolves.toBeDefined();
      await expect(
        enTantQue("siklon_comptes", () => db.query("update public.historique_alertes set fin = debut")),
      ).resolves.toBeDefined();
      await expect(enTantQue("siklon_comptes", () => db.query("delete from public.historique_alertes"))).rejects.toThrow(
        /permission denied/,
      );
    });

    it("siklon_lecture lit l'historique mais ne peut ni l'écrire, ni le modifier, ni le supprimer", async () => {
      await expect(enTantQue("siklon_lecture", () => db.query("select 1 from public.historique_alertes"))).resolves.toBeDefined();
      for (const requete of [AJOUT, "update public.historique_alertes set fin = null", "delete from public.historique_alertes"]) {
        await expect(enTantQue("siklon_lecture", () => db.query(requete))).rejects.toThrow(/permission denied/);
      }
    });

    it.each(["anon", "authenticated", "siklon_import"])("%s n'y accède pas", async (role) => {
      await expect(enTantQue(role, () => db.query("select 1 from public.historique_alertes"))).rejects.toThrow(
        /permission denied/,
      );
    });
  });

  describe("liens arrêtés-cyclones recalculés à l'import HURDAT2 (US-34)", () => {
    // Droits de siklon_import sur les tables des arrêtés et de leurs liens aux cyclones.
    const DROITS_IMPORT_CATNAT = `
      select c.relname as "table", a.privilege_type as droit
        from pg_class c join pg_namespace n on n.oid = c.relnamespace, aclexplode(c.relacl) a
        join pg_roles r on r.oid = a.grantee
       where n.nspname = 'public' and c.relname in ('catnat_arretes', 'catnat_cyclones') and r.rolname = 'siklon_import'
       order by 1, 2
    `;

    it("siklon_import remplace l'historique et recalcule les liens", async () => {
      await enTantQue("siklon_import", async () => {
        await remplacerArretes(db, {
          fichier: "catnat_gaspar_2026-11-02.csv",
          arretes: [
            {
              idGaspar: "INTE8900001A",
              codeCommune: "97120",
              commune: "Pointe-à-Pitre",
              ileSlug: "guadeloupe",
              type: "VCY",
              dateDebut: "1989-09-17",
              dateFin: "1989-09-18",
              dateSignature: "1989-10-05",
              datePublicationJo: "1989-10-07",
            },
          ],
          liens: [],
        });
        await remplacerHistorique(db, {
          fichier: "hurdat2-1851-2024-040425.txt",
          sha256: "a".repeat(64),
          versionNhc: "2025-04-04",
          tempetes: [
            {
              id: "AL111989",
              bassin: "AL",
              numero: 11,
              annee: 1989,
              nom: "HUGO",
              points: [
                { horodatage: new Date("1989-09-17T06:00Z"), identifiant: "L", statut: "HU", lat: 16.2, lon: -61.5, ventKt: 120, pressionMb: 941 },
              ],
            },
          ],
          passages: [],
        });
      });
      expect((await db.query("select ile_slug, tempete_id, id_gaspar from public.catnat_cyclones")).rows).toEqual([
        { ile_slug: "guadeloupe", tempete_id: "AL111989", id_gaspar: "INTE8900001A" },
      ]);
    });

    it("sans droit en plus : lire, ajouter et supprimer, jamais modifier", async () => {
      expect((await db.query(DROITS_IMPORT_CATNAT)).rows).toEqual(
        ["catnat_arretes", "catnat_cyclones"].flatMap((table) =>
          ["DELETE", "INSERT", "SELECT"].map((droit) => ({ table, droit })),
        ),
      );
    });
  });

  it("les rôles du site gardent leurs droits", async () => {
    await expect(enTantQue("siklon_lecture", () => db.query("select 1 from public.hurdat2_tempetes"))).resolves.toBeDefined();
    await expect(enTantQue("siklon_import", () => db.query("delete from public.passages_iles"))).resolves.toBeDefined();
    await expect(enTantQue("siklon_comptes", () => db.query("select 1 from public.utilisateurs"))).resolves.toBeDefined();
  });
});
