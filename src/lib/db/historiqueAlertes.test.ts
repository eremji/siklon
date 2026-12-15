// @vitest-environment node
// Historique des alertes de chaque île (US-09), sur la base migrée, avec le rôle de la vérification.
import type { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { baseMigree } from "../test/poolPglite";
import { changerNiveauVigilance, lirePeriodes, lirePeriodesDesIles, lirePeriodesDuSysteme, synchroniserAlertesNhc } from "./historiqueAlertes";

const DEMARRAGE_PGLITE_MS = 30_000;

let db: PGlite;

beforeEach(async () => {
  db = await baseMigree();
  await db.exec("set role siklon_comptes");
}, DEMARRAGE_PGLITE_MS);

afterEach(async () => {
  await db.close();
});

describe("vigilance Météo-France", () => {
  it("un changement de niveau ajoute une période et clôt la précédente, sans l'effacer", async () => {
    await changerNiveauVigilance(db, "guadeloupe", { niveau: "jaune", systemeId: "al052027", heure: "2027-09-10T12:00:00Z" });
    await changerNiveauVigilance(db, "guadeloupe", { niveau: "orange", systemeId: "al052027", heure: "2027-09-10T18:00:00Z" });

    expect(await lirePeriodes(db, "guadeloupe")).toEqual([
      {
        ile: "guadeloupe",
        source: "meteo-france",
        niveau: "jaune",
        systemeId: "al052027",
        debut: "2027-09-10T12:00:00.000Z",
        fin: "2027-09-10T18:00:00.000Z",
      },
      {
        ile: "guadeloupe",
        source: "meteo-france",
        niveau: "orange",
        systemeId: "al052027",
        debut: "2027-09-10T18:00:00.000Z",
        fin: null,
      },
    ]);
  });

  it("le retour au vert clôt la période sans en ouvrir une autre", async () => {
    await changerNiveauVigilance(db, "martinique", { niveau: "jaune", systemeId: null, heure: "2027-09-10T12:00:00Z" });
    await changerNiveauVigilance(db, "martinique", { niveau: "vert", systemeId: null, heure: "2027-09-11T06:00:00Z" });

    expect(await lirePeriodes(db, "martinique")).toMatchObject([
      { niveau: "jaune", systemeId: null, debut: "2027-09-10T12:00:00.000Z", fin: "2027-09-11T06:00:00.000Z" },
    ]);
  });

  it("ne touche pas aux autres îles", async () => {
    await changerNiveauVigilance(db, "guadeloupe", { niveau: "jaune", systemeId: null, heure: "2027-09-10T12:00:00Z" });
    await changerNiveauVigilance(db, "martinique", { niveau: "vert", systemeId: null, heure: "2027-09-10T13:00:00Z" });

    expect(await lirePeriodes(db, "guadeloupe")).toMatchObject([{ niveau: "jaune", fin: null }]);
  });

  it("une même ouverture enregistrée deux fois ne donne qu'une période", async () => {
    const jaune = { niveau: "jaune" as const, systemeId: null, heure: "2027-09-10T12:00:00Z" };
    await changerNiveauVigilance(db, "guadeloupe", jaune);
    await changerNiveauVigilance(db, "guadeloupe", jaune);

    expect(await lirePeriodes(db, "guadeloupe")).toHaveLength(1);
  });
});

describe("alertes NHC", () => {
  const hwa = { code: "HWA" as const, systemeId: "al052027", debut: "2027-09-10T15:00:00Z" };
  const twa = { code: "TWA" as const, systemeId: "al062027", debut: "2027-09-10T21:00:00Z" };

  it("enregistre chaque alerte par code et par système, pas seulement la plus grave", async () => {
    await synchroniserAlertesNhc(db, "dominique", [hwa, twa], "2027-09-10T21:05:00Z");

    expect(await lirePeriodes(db, "dominique")).toEqual([
      { ile: "dominique", source: "nhc", niveau: "HWA", systemeId: "al052027", debut: "2027-09-10T15:00:00.000Z", fin: null },
      { ile: "dominique", source: "nhc", niveau: "TWA", systemeId: "al062027", debut: "2027-09-10T21:00:00.000Z", fin: null },
    ]);
  });

  it("clôt l'alerte qui disparaît, ouvre celle qui apparaît, garde celle qui continue", async () => {
    await synchroniserAlertesNhc(db, "dominique", [hwa], "2027-09-10T15:05:00Z");
    const hwr = { code: "HWR" as const, systemeId: "al052027", debut: "2027-09-11T03:00:00Z" };
    await synchroniserAlertesNhc(db, "dominique", [twa, hwr], "2027-09-11T03:05:00Z");
    // Une lecture suivante identique ne change rien.
    await synchroniserAlertesNhc(db, "dominique", [twa, hwr], "2027-09-11T03:06:00Z");

    expect(await lirePeriodes(db, "dominique")).toMatchObject([
      { niveau: "HWA", systemeId: "al052027", fin: "2027-09-11T03:05:00.000Z" },
      { niveau: "TWA", systemeId: "al062027", fin: null },
      { niveau: "HWR", systemeId: "al052027", fin: null },
    ]);
  });

  it("une île sans alerte clôt toutes ses alertes ouvertes", async () => {
    await synchroniserAlertesNhc(db, "dominique", [hwa, twa], "2027-09-10T21:05:00Z");
    await synchroniserAlertesNhc(db, "dominique", [], "2027-09-12T09:00:00Z");

    const periodes = await lirePeriodes(db, "dominique");
    expect(periodes.map((p) => p.fin)).toEqual(["2027-09-12T09:00:00.000Z", "2027-09-12T09:00:00.000Z"]);
  });

  it("ne clôt pas les périodes Météo-France de la même île", async () => {
    await changerNiveauVigilance(db, "dominique", { niveau: "jaune", systemeId: null, heure: "2027-09-10T12:00:00Z" });
    await synchroniserAlertesNhc(db, "dominique", [], "2027-09-12T09:00:00Z");

    expect(await lirePeriodes(db, "dominique")).toMatchObject([{ source: "meteo-france", fin: null }]);
  });

  it("une fin lue avant le début de l'avis reste au début : une période n'a jamais de durée négative", async () => {
    await synchroniserAlertesNhc(db, "dominique", [hwa], "2027-09-10T15:05:00Z");
    await synchroniserAlertesNhc(db, "dominique", [], "2027-09-10T14:00:00Z");

    expect(await lirePeriodes(db, "dominique")).toMatchObject([{ debut: hwa.debut.replace("Z", ".000Z"), fin: "2027-09-10T15:00:00.000Z" }]);
  });
});

describe("lecture par système", () => {
  it("rend les périodes de chaque île de ce système, île par île, de la plus ancienne à la plus récente", async () => {
    await changerNiveauVigilance(db, "martinique", { niveau: "jaune", systemeId: "al052027", heure: "2027-09-10T12:00:00Z" });
    await synchroniserAlertesNhc(db, "dominique", [{ code: "TWA", systemeId: "al052027", debut: "2027-09-10T09:00:00Z" }], "2027-09-10T09:05:00Z");
    await synchroniserAlertesNhc(db, "dominique", [{ code: "HWA", systemeId: "al052027", debut: "2027-09-10T15:00:00Z" }], "2027-09-10T15:05:00Z");
    await changerNiveauVigilance(db, "guadeloupe", { niveau: "jaune", systemeId: "al062027", heure: "2027-09-10T13:00:00Z" });
    await changerNiveauVigilance(db, "martinique", { niveau: "orange", systemeId: "al052027", heure: "2027-09-10T18:00:00Z" });
    await db.exec("set role siklon_lecture");

    expect(await lirePeriodesDuSysteme(db, "al052027")).toEqual([
      { ile: "dominique", source: "nhc", niveau: "TWA", systemeId: "al052027", debut: "2027-09-10T09:00:00.000Z", fin: "2027-09-10T15:05:00.000Z" },
      { ile: "dominique", source: "nhc", niveau: "HWA", systemeId: "al052027", debut: "2027-09-10T15:00:00.000Z", fin: null },
      { ile: "martinique", source: "meteo-france", niveau: "jaune", systemeId: "al052027", debut: "2027-09-10T12:00:00.000Z", fin: "2027-09-10T18:00:00.000Z" },
      { ile: "martinique", source: "meteo-france", niveau: "orange", systemeId: "al052027", debut: "2027-09-10T18:00:00.000Z", fin: null },
    ]);
  });
});

describe("lecture de plusieurs îles (US-29)", () => {
  it("rend les périodes des îles demandées seulement, de la plus ancienne à la plus récente", async () => {
    await changerNiveauVigilance(db, "guadeloupe", { niveau: "jaune", systemeId: "al052027", heure: "2027-09-10T12:00:00Z" });
    await synchroniserAlertesNhc(db, "dominique", [{ code: "TWA", systemeId: "al052027", debut: "2027-09-10T09:00:00Z" }], "2027-09-10T09:05:00Z");
    await changerNiveauVigilance(db, "martinique", { niveau: "jaune", systemeId: "al052027", heure: "2027-09-10T08:00:00Z" });
    await db.exec("set role siklon_lecture");

    expect(await lirePeriodesDesIles(db, ["guadeloupe", "dominique"])).toEqual([
      { ile: "dominique", source: "nhc", niveau: "TWA", systemeId: "al052027", debut: "2027-09-10T09:00:00.000Z", fin: null },
      { ile: "guadeloupe", source: "meteo-france", niveau: "jaune", systemeId: "al052027", debut: "2027-09-10T12:00:00.000Z", fin: null },
    ]);
  });

  it("sans île, ne lit rien", async () => {
    await changerNiveauVigilance(db, "guadeloupe", { niveau: "jaune", systemeId: "al052027", heure: "2027-09-10T12:00:00Z" });
    await db.exec("set role siklon_lecture");

    expect(await lirePeriodesDesIles(db, [])).toEqual([]);
  });
});
