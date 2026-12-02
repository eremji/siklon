// @vitest-environment node
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const cacheLife = vi.fn();
vi.mock("next/cache", () => ({ cacheLife }));
const telechargerControle = vi.fn();
const telechargerArchive = vi.fn();
vi.mock("./client", () => ({ telechargerControle, telechargerArchive }));
const derniereLectureEnCache = vi.fn();
vi.mock("@/lib/db/secoursEnCache", () => ({ derniereLectureEnCache }));

const { vigilanceAffichee, DUREE_CACHE_CONTROLE, SOURCES_METEO_FRANCE, issueControleEnCache, issueBulletinsEnCache } =
  await import("./source");
const { raisonEchec } = await import("@/lib/nhc/journal");
const { INTERVALLE_CONTROLE_VIGILANCE_S } = await import("@/lib/constantes");

describe("vigilanceAffichee : niveau montré par les pages (US-11)", () => {
  afterEach(() => vi.restoreAllMocks());

  it("montre le dernier niveau lu, gardé en base, quand Météo-France ne répond pas", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    telechargerControle.mockRejectedValue(new Error("HTTP 503"));
    derniereLectureEnCache.mockResolvedValue({
      contenu: { niveau: "orange", misAJour: "2026-09-10T12:00:00.000Z" },
      luLe: "2026-09-10T15:00:00.000Z",
    });

    const etat = await vigilanceAffichee("CDPV85TFFF");

    expect(derniereLectureEnCache).toHaveBeenCalledWith("vigilance:CDPV85TFFF");
    expect(etat).toMatchObject({ etat: "ok", niveau: "orange", misAJour: "2026-09-10T12:00:00.000Z" });
    expect(etat.etat === "ok" && etat.echecLe).toEqual(expect.any(String));
  });
});

describe("cadence de lecture de Météo-France (US-11)", () => {
  afterEach(() => {
    cacheLife.mockReset();
    telechargerControle.mockReset();
    telechargerArchive.mockReset();
    vi.restoreAllMocks();
  });

  it("relit le fichier de contrôle chaque minute", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    telechargerControle.mockRejectedValue(new Error("HTTP 503"));
    derniereLectureEnCache.mockResolvedValue(null);

    await vigilanceAffichee("CDPV85TFFR");

    expect(INTERVALLE_CONTROLE_VIGILANCE_S).toBe(60);
    expect(DUREE_CACHE_CONTROLE.revalidate).toBe(INTERVALLE_CONTROLE_VIGILANCE_S);
    expect(cacheLife).toHaveBeenCalledWith(DUREE_CACHE_CONTROLE);
  });

  it("ne télécharge l'archive que sous le checksum du contrôle, gardée tant qu'il ne change pas", async () => {
    telechargerControle.mockResolvedValue({ checksum: "1607393573", taille: 1079247 });
    telechargerArchive.mockResolvedValue(new Uint8Array(readFileSync(new URL("./__fixtures__/vigilance-om-antilles.zip", import.meta.url))));
    vi.spyOn(console, "warn").mockImplementation(() => {});

    await vigilanceAffichee("CDPV85TFFR");

    expect(telechargerArchive).toHaveBeenCalledOnce();
    expect(cacheLife).toHaveBeenCalledWith("days");
  });

  it("garde l'échec du fichier de contrôle en cache avec la même durée : la lecture en cache se résout avec l'échec (#175)", async () => {
    telechargerControle.mockRejectedValue(new Error("HTTP 503"));

    expect(await issueControleEnCache()).toEqual({ ok: false, nom: "Error", message: "HTTP 503" });
    expect(cacheLife).toHaveBeenCalledOnce();
    expect(cacheLife).toHaveBeenCalledWith(DUREE_CACHE_CONTROLE);
  });

  it("rend toujours un rejet aux appelants, avec la même raison d'échec dans le journal (#175)", async () => {
    telechargerControle.mockRejectedValue(new Error("HTTP 503"));

    const erreur = await SOURCES_METEO_FRANCE.controle().catch((e: unknown) => e);

    expect(erreur).toBeInstanceOf(Error);
    expect(raisonEchec(erreur)).toBe("Error: HTTP 503");
  });

  it("ne garde en cache ni le texte reçu (message de SyntaxError) ni la clé d'API (#175)", async () => {
    vi.stubEnv("METEOFRANCE_API_KEY", "cle-secrete");
    telechargerControle.mockRejectedValue(new SyntaxError("Unexpected token '<', \"<html>reçu\" is not valid JSON"));

    const issue = await issueControleEnCache();
    const erreur = await SOURCES_METEO_FRANCE.controle().catch((e: unknown) => e);

    expect(issue).toEqual({ ok: false, nom: "SyntaxError", message: "" });
    expect(JSON.stringify(issue)).not.toContain("cle-secrete");
    expect(erreur).toBeInstanceOf(SyntaxError);
    expect(raisonEchec(erreur)).toBe("JSON invalide");
    vi.unstubAllEnvs();
  });

  it("garde la lecture réussie du fichier de contrôle, comme avant (#175)", async () => {
    telechargerControle.mockResolvedValue({ checksum: "1607393573", taille: 1079247 });

    expect(await issueControleEnCache()).toEqual({ ok: true, valeur: { checksum: "1607393573", taille: 1079247 } });
    expect(await SOURCES_METEO_FRANCE.controle()).toEqual({ checksum: "1607393573", taille: 1079247 });
  });

  it("garde l'échec de l'archive une minute seulement, jamais « days » : une panne ne dure pas des jours (#175)", async () => {
    telechargerArchive.mockRejectedValue(new Error("HTTP 503"));

    expect(await issueBulletinsEnCache("1607393573")).toEqual({ ok: false, nom: "Error", message: "HTTP 503" });
    expect(cacheLife).toHaveBeenCalledOnce();
    expect(cacheLife).toHaveBeenCalledWith(DUREE_CACHE_CONTROLE);
    expect(cacheLife).not.toHaveBeenCalledWith("days");

    const erreur = await SOURCES_METEO_FRANCE.bulletins("1607393573").catch((e: unknown) => e);
    expect(raisonEchec(erreur)).toBe("Error: HTTP 503");
  });

  it("garde l'archive lue « days » une seule fois par lecture (#175)", async () => {
    telechargerArchive.mockResolvedValue(new Uint8Array(readFileSync(new URL("./__fixtures__/vigilance-om-antilles.zip", import.meta.url))));
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const issue = await issueBulletinsEnCache("1607393573");

    expect(issue.ok).toBe(true);
    expect(cacheLife).toHaveBeenCalledOnce();
    expect(cacheLife).toHaveBeenCalledWith("days");
  });

  it("est partagé entre instances : « use cache: remote » pour chaque lecture, jamais « use cache » seul", () => {
    const source = readFileSync(new URL("./source.ts", import.meta.url), "utf8");

    expect(source.match(/"use cache: remote";/g)).toHaveLength(2);
    expect(source).not.toMatch(/"use cache";/);
  });
});
