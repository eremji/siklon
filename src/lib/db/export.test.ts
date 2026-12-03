// @vitest-environment node
// Export des données personnelles (US-13), sur la base migrée, avec le rôle du site.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { baseMigree } from "../test/poolPglite";
import { enregistrerAbonnement } from "./abonnementsPush";
import { ajouterElementPerso, cocherElement, cocherElementPerso, masquerElement } from "./checklist";
import { exporterDonnees } from "./export";
import { enregistrerIlesSuivies } from "./ilesSuivies";
import { enregistrerAccordEmail, reserverEnvoi } from "./notifications";

const DEMARRAGE_PGLITE_MS = 30_000;
const MAINTENANT = new Date("2026-12-03T14:30:00.000Z");
const DATE_ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

// Valeurs qui ne doivent jamais sortir de la base.
const SECRETS = [
  "empreinte-secrete",
  "jeton-de-session-secret",
  "jeton-acces-secret",
  "jeton-rafraichissement-secret",
  "jeton-identite-secret",
  "chemin-appareil-secret",
  "cle-p256dh-secrete",
  "cle-auth-secrete",
  "code-de-reinitialisation-secret",
];

let db: PGlite;
let alice: string;
let bruno: string;

async function creerUtilisateur(email: string, langue: "fr" | "en") {
  const {
    rows: [{ id }],
  } = await db.query<{ id: string }>(
    "insert into public.utilisateurs (nom, email, email_verifie, langue) values ('', $1, true, $2) returning id",
    [email, langue],
  );
  return id;
}

beforeAll(async () => {
  db = await baseMigree();
  await db.exec("set role siklon_comptes");

  alice = await creerUtilisateur("alice@exemple.org", "en");
  await enregistrerIlesSuivies(db, alice, ["martinique", "guadeloupe"]);
  await enregistrerAccordEmail(db, alice, true);
  await cocherElement(db, alice, "vert-eau", true);
  await masquerElement(db, alice, "vert-radio", true);
  const perso = await ajouterElementPerso(db, alice, "Croquettes du chat");
  await cocherElementPerso(db, alice, perso, true);
  await reserverEnvoi(db, alice, "rayon:martinique:AL092026", "email");
  await enregistrerAbonnement(db, alice, {
    endpoint: "https://fcm.googleapis.com/fcm/send/chemin-appareil-secret",
    cles: { p256dh: "cle-p256dh-secrete", auth: "cle-auth-secrete" },
  });
  await db.query(
    `insert into public.sessions (utilisateur_id, jeton, expire_le, modifie_le)
     values ($1, 'jeton-de-session-secret', '2026-12-10T00:00:00Z', '2026-12-03T00:00:00Z')`,
    [alice],
  );
  await db.query(
    `insert into public.comptes_lies (utilisateur_id, fournisseur, compte_fournisseur, mot_de_passe_hache, modifie_le)
     values ($1, 'credential', $2, 'empreinte-secrete', '2026-12-03T00:00:00Z')`,
    [alice, alice],
  );
  await db.query(
    `insert into public.comptes_lies
       (utilisateur_id, fournisseur, compte_fournisseur, jeton_acces, jeton_rafraichissement, jeton_identite, portee, modifie_le)
     values ($1, 'google', '1098765', 'jeton-acces-secret', 'jeton-rafraichissement-secret', 'jeton-identite-secret',
       'openid email', '2026-12-03T00:00:00Z')`,
    [alice],
  );
  await db.query(
    `insert into public.verifications (identifiant, valeur, expire_le)
     values ('reset-password:code-de-reinitialisation-secret', $1, '2026-12-03T15:00:00Z')`,
    [alice],
  );

  bruno = await creerUtilisateur("bruno@exemple.org", "fr");
  await enregistrerIlesSuivies(db, bruno, ["saint-barthelemy"]);
  await cocherElement(db, bruno, "orange-carburant", true);
  await ajouterElementPerso(db, bruno, "Bouteille de gaz de Bruno");
  await reserverEnvoi(db, bruno, "rayon:saint-barthelemy:AL092026", "push");
}, DEMARRAGE_PGLITE_MS);

afterAll(async () => {
  await db.close();
});

const exporter = async (utilisateur: string) => {
  const donnees = await exporterDonnees(db, utilisateur, MAINTENANT);
  // Ce que lira la personne : le fichier JSON, dates comprises.
  return JSON.parse(JSON.stringify(donnees));
};

describe("export des données d'un compte", () => {
  it("contient le compte, les îles suivies, l'accord e-mail et la checklist", async () => {
    const fichier = await exporter(alice);
    expect(fichier.source).toBe("Siklon");
    expect(fichier.exporteLe).toBe("2026-12-03T14:30:00.000Z");
    expect(fichier.compte).toEqual({
      email: "alice@exemple.org",
      emailConfirme: true,
      langue: "en",
      creeLe: expect.stringMatching(DATE_ISO),
      modifieLe: expect.stringMatching(DATE_ISO),
    });
    expect(fichier.ilesSuivies.map((i: { ile: string }) => i.ile).sort()).toEqual(["guadeloupe", "martinique"]);
    expect(fichier.ilesSuivies[0].creeLe).toMatch(DATE_ISO);
    expect(fichier.alertesEmail).toEqual({ accord: true, modifieLe: expect.stringMatching(DATE_ISO) });
    expect(fichier.checklist.elements).toEqual([
      { element: "vert-eau", coche: true, masque: false, modifieLe: expect.stringMatching(DATE_ISO) },
      { element: "vert-radio", coche: false, masque: true, modifieLe: expect.stringMatching(DATE_ISO) },
    ]);
    expect(fichier.checklist.elementsAjoutes).toEqual([
      {
        texte: "Croquettes du chat",
        coche: true,
        creeLe: expect.stringMatching(DATE_ISO),
        modifieLe: expect.stringMatching(DATE_ISO),
      },
    ]);
  });

  it("contient les alertes envoyées, les appareils abonnés, les connexions et les sessions", async () => {
    const fichier = await exporter(alice);
    expect(fichier.journalAlertes).toEqual([
      { alerte: "rayon:martinique:AL092026", canal: "email", creeLe: expect.stringMatching(DATE_ISO) },
    ]);
    expect(fichier.appareilsAbonnes).toEqual([
      { service: "fcm.googleapis.com", creeLe: expect.stringMatching(DATE_ISO) },
    ]);
    expect(fichier.moyensDeConnexion).toEqual(
      expect.arrayContaining([
        {
          fournisseur: "credential",
          identifiant: alice,
          autorisations: null,
          creeLe: expect.stringMatching(DATE_ISO),
          modifieLe: "2026-12-03T00:00:00.000Z",
        },
        {
          fournisseur: "google",
          identifiant: "1098765",
          autorisations: "openid email",
          creeLe: expect.stringMatching(DATE_ISO),
          modifieLe: "2026-12-03T00:00:00.000Z",
        },
      ]),
    );
    expect(fichier.moyensDeConnexion).toHaveLength(2);
    expect(fichier.sessions).toEqual([
      {
        creeLe: expect.stringMatching(DATE_ISO),
        modifieLe: "2026-12-03T00:00:00.000Z",
        expireLe: "2026-12-10T00:00:00.000Z",
      },
    ]);
    expect(fichier.liensEnAttente).toEqual([
      { creeLe: expect.stringMatching(DATE_ISO), expireLe: "2026-12-03T15:00:00.000Z" },
    ]);
  });

  it("ne contient aucun secret : mot de passe, jetons, codes, adresse et clés d'abonnement", async () => {
    const texte = JSON.stringify(await exporter(alice));
    for (const secret of SECRETS) expect(texte).not.toContain(secret);
  });

  it("ne contient rien d'un autre compte", async () => {
    const texte = JSON.stringify(await exporter(alice));
    for (const autre of ["bruno", "saint-barthelemy", "orange-carburant", "Bouteille de gaz", bruno]) {
      expect(texte).not.toContain(autre);
    }
    const deBruno = JSON.stringify(await exporter(bruno));
    expect(deBruno).toContain("Bouteille de gaz de Bruno");
    for (const autre of ["alice", "martinique", "vert-eau", "Croquettes", "1098765", alice]) {
      expect(deBruno).not.toContain(autre);
    }
  });

  it("un compte neuf a un fichier complet, aux listes vides et sans accord", async () => {
    const neuf = await creerUtilisateur("neuf@exemple.org", "fr");
    const fichier = await exporter(neuf);
    expect(fichier).toMatchObject({
      ilesSuivies: [],
      alertesEmail: { accord: false, modifieLe: null },
      appareilsAbonnes: [],
      journalAlertes: [],
      checklist: { elements: [], elementsAjoutes: [] },
      moyensDeConnexion: [],
      sessions: [],
      liensEnAttente: [],
    });
  });

  it("ne renvoie rien pour un compte qui n'existe pas", async () => {
    expect(await exporterDonnees(db, "00000000-0000-0000-0000-000000000000", MAINTENANT)).toBeNull();
  });

  // Garde-fou : une nouvelle table liée au compte doit être ajoutée à l'export (US-13).
  it("couvre toutes les tables liées au compte", async () => {
    const { rows } = await db.query<{ table: string }>(
      `select conrelid::regclass::text as table from pg_constraint
       where contype = 'f' and confrelid = 'public.utilisateurs'::regclass order by 1`,
    );
    expect(rows.map((ligne) => ligne.table)).toEqual([
      "abonnements_push",
      "checklist_elements",
      "checklist_elements_perso",
      "comptes_lies",
      "iles_suivies",
      "notifications_envoyees",
      "preferences_alertes",
      "sessions",
    ]);
  });
});
