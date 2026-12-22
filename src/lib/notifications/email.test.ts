// @vitest-environment node
// Alertes par e-mail (US-07, livraison 4) : base migrée, service d'envoi simulé (aucun réseau).
import type { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Destinataire, enregistrerAccordEmail, reserverEnvoi } from "../db/notifications";
import { EnvoiEmailError, QuotaEmailsError } from "../emails/brevo";
import type { EmailSortant, ServiceEmails } from "../emails/types";
import { trouverIle } from "../iles";
import { baseMigree } from "../test/poolPglite";
import { canalEmail } from "./email";
import type { Evenement } from "./evenements";
import { messageEmailAlerte } from "./messageEmail";
import { contenuNotification } from "./textes";

const DEMARRAGE_PGLITE_MS = 30_000;
const BASE = "https://siklon.exemple";

const EVENEMENT: Evenement = {
  type: "changement-niveau",
  cle: "niveau:haiti:HWA:2026-09-10T15:00:00.000Z",
  ile: trouverIle("haiti")!,
  precedent: "aucune",
  niveau: "HWA",
  misAJour: "2026-09-10T15:00:00.000Z",
};
const MAINTENANT = new Date("2026-09-10T15:05:00.000Z");
const CONTENU = contenuNotification(EVENEMENT, BASE, "fr");

let db: PGlite;
let numero = 0;

beforeEach(async () => {
  db = await baseMigree();
  await db.exec("set role siklon_comptes");
}, DEMARRAGE_PGLITE_MS);

afterEach(async () => {
  vi.restoreAllMocks();
  await db.close();
});

async function destinataire({ accord = true } = {}): Promise<Destinataire> {
  const email = `alerte${++numero}@exemple.org`;
  const {
    rows: [{ id }],
  } = await db.query<{ id: string }>(
    "insert into public.utilisateurs (nom, email, email_verifie, langue) values ('', $1, true, 'fr') returning id",
    [email],
  );
  if (accord) await enregistrerAccordEmail(db, id, true);
  return { id, email, langue: "fr", alertesEmail: accord };
}

/** Service d'envoi simulé : garde les e-mails envoyés, ou rejette avec l'erreur donnée. */
function serviceSimule(echec?: (message: EmailSortant) => Error | undefined) {
  const envoyes: EmailSortant[] = [];
  const service: ServiceEmails = {
    envoyer: vi.fn(async (message: EmailSortant) => {
      const erreur = echec?.(message);
      if (erreur) throw erreur;
      envoyes.push(message);
    }),
    effacer: vi.fn(async () => {}),
  };
  return { service, envoyes };
}

describe("envoi d'une alerte par e-mail", () => {
  it("n'écrit pas à un utilisateur qui n'a pas donné son accord, et ne réserve rien", async () => {
    const sans = await destinataire({ accord: false });
    const { service, envoyes } = serviceSimule();

    const bilan = await canalEmail(db, { service, base: BASE })({ destinataire: sans, cle: "rayon:haiti:al072026", contenu: CONTENU, evenement: EVENEMENT });

    expect(bilan).toEqual({ envoyes: 0, echecs: 0 });
    expect(envoyes).toEqual([]);
    expect(await reserverEnvoi(db, sans.id, "rayon:haiti:al072026", "email")).toBe(true);
  });

  it("écrit dans la langue du compte (US-10)", async () => {
    const avec: Destinataire = { ...(await destinataire()), langue: "en" };
    const { service, envoyes } = serviceSimule();
    const contenu = contenuNotification(EVENEMENT, BASE, "en");

    await canalEmail(db, { service, base: BASE })({ destinataire: avec, cle: EVENEMENT.cle, contenu, evenement: EVENEMENT });

    expect(envoyes[0].sujet).toBe("Haiti: Hurricane Watch, conditions possible");
  });

  it("écrit une seule fois la même alerte à un utilisateur qui a donné son accord", async () => {
    const avec = await destinataire();
    const { service, envoyes } = serviceSimule();
    const envoyer = canalEmail(db, { service, base: BASE, maintenant: () => MAINTENANT });
    const alerte = { destinataire: avec, cle: "rayon:haiti:al072026", contenu: CONTENU, evenement: EVENEMENT };

    expect(await envoyer(alerte)).toEqual({ envoyes: 1, echecs: 0 });
    expect(await envoyer(alerte)).toEqual({ envoyes: 0, echecs: 0 });

    expect(envoyes).toEqual([
      { a: avec.email, ...messageEmailAlerte(EVENEMENT, { base: BASE, langue: "fr", maintenant: MAINTENANT }) },
    ]);
  });

  it("au plafond quotidien, n'écrit plus et ne réserve rien, pour laisser la place aux e-mails de connexion", async () => {
    const [a, b, c] = [await destinataire(), await destinataire(), await destinataire()];
    const { service, envoyes } = serviceSimule();
    const journal = vi.spyOn(console, "warn").mockImplementation(() => {});
    const envoyer = canalEmail(db, { service, base: BASE, plafond: 2 });

    for (const d of [a, b, c]) await envoyer({ destinataire: d, cle: "rayon:haiti:al072026", contenu: CONTENU, evenement: EVENEMENT });

    expect(envoyes.map((e) => e.a)).toEqual([a.email, b.email]);
    // Le jour suivant, cette alerte pourra encore partir.
    expect(await reserverEnvoi(db, c.id, "rayon:haiti:al072026", "email")).toBe(true);
    expect(journal).toHaveBeenCalledOnce();
    expect(journal.mock.calls[0][0]).toMatch(/^\[alertes\] plafond quotidien des e-mails d'alerte atteint \(2\)/);
    expect(journal.mock.calls.flat().join(" ")).not.toContain("@exemple.org");
  });

  it("quand Brevo signale le quota atteint, n'essaie plus d'écrire pendant ce passage", async () => {
    const [a, b] = [await destinataire(), await destinataire()];
    const { service } = serviceSimule(() => new QuotaEmailsError("Brevo a refusé l'envoi (402)"));
    const journal = vi.spyOn(console, "error").mockImplementation(() => {});
    const envoyer = canalEmail(db, { service, base: BASE });

    expect(await envoyer({ destinataire: a, cle: "rayon:cuba:al072026", contenu: CONTENU, evenement: EVENEMENT })).toEqual({ envoyes: 0, echecs: 1 });
    expect(await envoyer({ destinataire: b, cle: "rayon:cuba:al072026", contenu: CONTENU, evenement: EVENEMENT })).toEqual({ envoyes: 0, echecs: 0 });

    expect(service.envoyer).toHaveBeenCalledOnce();
    expect(journal).toHaveBeenCalledWith("[alertes] Brevo signale le quota d'e-mails atteint : e-mails d'alerte suspendus pour ce passage");
  });

  it("journalise un autre échec sans l'adresse, et continue avec les utilisateurs suivants", async () => {
    const [a, b] = [await destinataire(), await destinataire()];
    const { service, envoyes } = serviceSimule((message) =>
      message.a === a.email ? new EnvoiEmailError(`Brevo a refusé l'envoi pour ${a.email}`) : undefined,
    );
    const journal = vi.spyOn(console, "error").mockImplementation(() => {});
    const envoyer = canalEmail(db, { service, base: BASE });

    expect(await envoyer({ destinataire: a, cle: "rayon:cuba:al072026", contenu: CONTENU, evenement: EVENEMENT })).toEqual({ envoyes: 0, echecs: 1 });
    expect(await envoyer({ destinataire: b, cle: "rayon:cuba:al072026", contenu: CONTENU, evenement: EVENEMENT })).toEqual({ envoyes: 1, echecs: 0 });

    expect(envoyes.map((e) => e.a)).toEqual([b.email]);
    expect(journal).toHaveBeenCalledWith("[alertes] échec d'un e-mail d'alerte (EnvoiEmailError)");
    expect(journal.mock.calls.flat().join(" ")).not.toContain("@exemple.org");
  });
});
