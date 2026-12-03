// @vitest-environment node
// Téléchargement des données du compte (US-13) : vraie authentification (Better Auth) sur un
// Postgres en mémoire, pour prouver que seule la session décide de ce qui sort.
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { enregistrerIlesSuivies } from "@/lib/db/ilesSuivies";
import { baseMigree, poolPglite } from "@/lib/test/poolPglite";

const requete = vi.hoisted(() => ({ entetes: new Headers() }));
const base = vi.hoisted(() => ({ pool: undefined as unknown }));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => requete.entetes, cookies: async () => ({ set: () => {} }) }));
vi.mock("next/server", () => ({ after: (tache: () => unknown) => void tache(), connection: async () => {} }));
vi.mock("@/lib/db/pool", () => ({ connexionComptes: () => base.pool }));

const { GET } = await import("./route");
const { appelerAuth } = await import("@/lib/auth/serveur");

const DEMARRAGE_PGLITE_MS = 30_000;
const SITE = "http://localhost:3000";
const MOT_DE_PASSE = "un mot de passe solide";

let db: PGlite;

/** Crée un compte par le vrai parcours d'inscription et renvoie son identifiant et son cookie. */
async function inscrire(email: string, ip: string) {
  const reponse = await fetchAuth("/sign-up/email", { email, password: MOT_DE_PASSE, name: "", langue: "fr" }, ip);
  const cookie = reponse.headers
    .getSetCookie()
    .map((ligne) => ligne.split(";")[0])
    .join("; ");
  const {
    rows: [{ id }],
  } = await db.query<{ id: string }>("select id from public.utilisateurs where email = $1", [email]);
  return { id, email, cookie };
}

// Instance identique à celle du site, sur la même base et avec le même secret : ses cookies sont
// ceux que le site reconnaît.
let fetchAuth: (chemin: string, corps: object, ip: string) => Promise<Response>;

let alice: Awaited<ReturnType<typeof inscrire>>;
let bruno: Awaited<ReturnType<typeof inscrire>>;

beforeAll(async () => {
  vi.stubEnv("BETTER_AUTH_SECRET", "secret-de-test-".repeat(3));
  vi.stubEnv("BETTER_AUTH_URL", SITE);
  vi.stubEnv("BREVO_API_KEY", "");
  vi.stubEnv("EMAILS_DOSSIER", "");
  vi.spyOn(console, "info").mockImplementation(() => {});

  db = await baseMigree();
  await db.exec("set role siklon_comptes");
  base.pool = {
    ...poolPglite(db),
    query: (texte: string, params?: unknown[]) => db.query(texte, params),
  };

  const { betterAuth } = await import("better-auth");
  const { optionsAuth } = await import("@/lib/auth/options");
  const auth = betterAuth(
    optionsAuth({
      database: poolPglite(db),
      secret: process.env.BETTER_AUTH_SECRET!,
      baseURL: SITE,
      emails: { envoyer: async () => {}, effacer: async () => {} },
    }),
  );
  fetchAuth = (chemin, corps, ip) =>
    auth.handler(
      new Request(`${SITE}/api/auth${chemin}`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: SITE, "x-forwarded-for": ip },
        body: JSON.stringify(corps),
      }),
    );

  alice = await inscrire("alice@exemple.org", "203.0.113.1");
  bruno = await inscrire("bruno@exemple.org", "203.0.113.2");
  await enregistrerIlesSuivies(db, alice.id, ["martinique"]);
  await enregistrerIlesSuivies(db, bruno.id, ["guadeloupe"]);
}, DEMARRAGE_PGLITE_MS);

afterAll(async () => {
  vi.unstubAllEnvs();
  await db.close();
});

beforeEach(() => {
  requete.entetes = new Headers();
});

const telecharger = (cookie?: string) => {
  requete.entetes = new Headers(cookie ? { cookie } : {});
  return GET();
};

describe("GET /api/compte/export", () => {
  it("connecté : un fichier JSON à télécharger, jamais mis en cache", async () => {
    const reponse = await telecharger(alice.cookie);
    expect(reponse.status).toBe(200);
    expect(reponse.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(reponse.headers.get("content-disposition")).toMatch(
      /^attachment; filename="siklon-mes-donnees-\d{4}-\d{2}-\d{2}\.json"$/,
    );
    expect(reponse.headers.get("cache-control")).toBe("private, no-store");
    expect(reponse.headers.get("x-content-type-options")).toBe("nosniff");
    const fichier = await reponse.json();
    expect(fichier.compte.email).toBe(alice.email);
    expect(fichier.ilesSuivies.map((i: { ile: string }) => i.ile)).toEqual(["martinique"]);
    expect(fichier.sessions).toHaveLength(1);
  });

  it("chacun ne reçoit que ses données : celles d'un autre compte restent inaccessibles", async () => {
    const deAlice = await (await telecharger(alice.cookie)).text();
    const deBruno = await (await telecharger(bruno.cookie)).text();
    for (const autre of [bruno.email, bruno.id, "guadeloupe"]) expect(deAlice).not.toContain(autre);
    for (const autre of [alice.email, alice.id, "martinique"]) expect(deBruno).not.toContain(autre);
    expect(deBruno).toContain(bruno.email);
  });

  it("ne contient ni l'empreinte du mot de passe ni le jeton de session", async () => {
    const texte = await (await telecharger(alice.cookie)).text();
    const {
      rows: [{ jeton, empreinte }],
    } = await db.query<{ jeton: string; empreinte: string }>(
      `select s.jeton, c.mot_de_passe_hache as empreinte
       from public.sessions s join public.comptes_lies c using (utilisateur_id) where s.utilisateur_id = $1`,
      [alice.id],
    );
    expect(texte).not.toContain(jeton);
    expect(texte).not.toContain(empreinte);
    expect(texte).not.toContain(MOT_DE_PASSE);
  });

  it.each([
    ["sans session", undefined],
    ["avec un cookie inventé", "siklon.session_token=jeton-invente.signature"],
  ])("%s : refus, sans aucune donnée", async (_cas, cookie) => {
    const reponse = await telecharger(cookie);
    expect(reponse.status).toBe(401);
    expect(reponse.headers.get("cache-control")).toBe("private, no-store");
    expect(reponse.headers.get("content-disposition")).toBeNull();
    const texte = await reponse.text();
    expect(texte).not.toContain("@exemple.org");
    expect(texte).toContain("Connectez-vous");
  });

  it("après la déconnexion, l'ancien cookie ne donne plus rien", async () => {
    const claire = await inscrire("claire@exemple.org", "203.0.113.3");
    requete.entetes = new Headers({ cookie: claire.cookie, origin: SITE, "x-forwarded-for": "203.0.113.3" });
    expect((await appelerAuth("/sign-out", {}, "fr")).ok).toBe(true);
    expect((await telecharger(claire.cookie)).status).toBe(401);
  });
});
