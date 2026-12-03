import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ id: null as string | null, erreur: null as Error | null }));
const base = vi.hoisted(() => ({ slugs: [] as string[], erreur: null as Error | null }));

vi.mock("@/lib/auth/serveur", () => ({
  idUtilisateurCourant: async () => {
    if (session.erreur) throw session.erreur;
    return session.id;
  },
}));
vi.mock("@/lib/db/pool", () => ({ connexionComptes: () => ({}) }));
vi.mock("@/lib/db/ilesSuivies", () => ({
  lireIlesSuivies: async () => {
    if (base.erreur) throw base.erreur;
    return base.slugs;
  },
}));

import { ilesSuiviesCourantes } from "./ilesSuiviesCourantes";

describe("ilesSuiviesCourantes (US-14)", () => {
  beforeEach(() => {
    session.id = null;
    session.erreur = null;
    base.slugs = [];
    base.erreur = null;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("ne renvoie aucune île pour un visiteur sans compte", async () => {
    expect(await ilesSuiviesCourantes()).toEqual([]);
  });

  it("renvoie les îles suivies du compte connecté, dans l'ordre de la liste des îles", async () => {
    session.id = "u1";
    base.slugs = ["guadeloupe", "dominique"];
    expect((await ilesSuiviesCourantes()).map(({ slug }) => slug)).toEqual(["guadeloupe", "dominique"]);
  });

  it("sans réponse de la base, l'accueil reste celui d'un visiteur plutôt que de tomber en erreur", async () => {
    session.id = "u1";
    base.erreur = new Error("base injoignable");
    expect(await ilesSuiviesCourantes()).toEqual([]);

    session.erreur = new Error("session illisible");
    expect(await ilesSuiviesCourantes()).toEqual([]);
  });
});
