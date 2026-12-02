// @vitest-environment node
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import actifs from "./__fixtures__/current-storms-actifs.json";

vi.mock("server-only", () => ({}));
const cacheLife = vi.fn();
vi.mock("next/cache", () => ({ cacheLife }));

const { INTERVALLE_MAX_LECTURE_NHC_MIN } = await import("@/lib/constantes");
const { raisonEchec } = await import("./journal");
const {
  DUREE_CACHE_NHC,
  fluxEnCache,
  issueFluxEnCache,
  issuePositionsEnCache,
  issuePrevisionEnCache,
  issueWatchesEnCache,
  positionsEnCache,
  previsionEnCache,
  watchesEnCache,
} = await import("./cache");

describe("cache partagé des flux NHC", () => {
  const fetchSimule = vi.fn<typeof fetch>();

  beforeEach(() => vi.stubGlobal("fetch", fetchSimule));
  afterEach(() => {
    fetchSimule.mockReset();
    cacheLife.mockReset();
    vi.unstubAllGlobals();
  });

  it("relit le NHC au plus une fois par minute", () => {
    expect(DUREE_CACHE_NHC).toEqual({ stale: 60, revalidate: 60, expire: 300 });
  });

  it("relit le flux CurrentStorms au moins toutes les 15 minutes : aucune lecture gardée plus longtemps (US-11)", () => {
    expect(INTERVALLE_MAX_LECTURE_NHC_MIN).toBe(15);
    expect(DUREE_CACHE_NHC.revalidate).toBeLessThanOrEqual(INTERVALLE_MAX_LECTURE_NHC_MIN * 60);
    expect(DUREE_CACHE_NHC.expire).toBeLessThanOrEqual(INTERVALLE_MAX_LECTURE_NHC_MIN * 60);
  });

  it("met en cache le flux CurrentStorms avec cette durée", async () => {
    fetchSimule.mockResolvedValue(new Response(JSON.stringify(actifs)));

    const flux = await fluxEnCache();

    expect(cacheLife).toHaveBeenCalledWith(DUREE_CACHE_NHC);
    expect(flux.systemes).toHaveLength(3);
  });

  it("est partagé entre instances : « use cache: remote » pour chaque lecture, jamais « use cache » seul", () => {
    const source = readFileSync(new URL("./cache.ts", import.meta.url), "utf8");

    expect(source.match(/"use cache: remote";/g)).toHaveLength(4);
    expect(source).not.toMatch(/"use cache";/);
  });

  it("garde l'échec en cache avec la même durée : la lecture en cache se résout avec l'échec au lieu de rejeter (#173)", async () => {
    fetchSimule.mockImplementation(async () => new Response("", { status: 503 }));
    const echec = { ok: false, nom: "Error", message: "HTTP 503" };

    expect(await issueFluxEnCache()).toEqual(echec);
    expect(await issuePrevisionEnCache("AT1")).toEqual(echec);
    expect(await issueWatchesEnCache("AT1")).toEqual(echec);
    expect(await issuePositionsEnCache("AT1")).toEqual(echec);
    expect(cacheLife).toHaveBeenCalledTimes(4);
    for (const [duree] of cacheLife.mock.calls) expect(duree).toEqual(DUREE_CACHE_NHC);
  });

  it("rend toujours un rejet aux appelants, avec la même raison d'échec dans le journal (#173)", async () => {
    fetchSimule.mockImplementation(async () => new Response("", { status: 503 }));

    for (const lecture of [fluxEnCache(), previsionEnCache("AT1"), watchesEnCache("AT1"), positionsEnCache("AT1")]) {
      const erreur = await lecture.catch((e: unknown) => e);
      expect(raisonEchec(erreur)).toBe("Error: HTTP 503");
    }
  });

  it("garde le type d'un délai dépassé dans la raison d'échec (#173)", async () => {
    fetchSimule.mockRejectedValue(new DOMException("The operation was aborted due to timeout", "TimeoutError"));

    const erreur = await fluxEnCache().catch((e: unknown) => e);

    expect(raisonEchec(erreur)).toBe("TimeoutError: The operation was aborted due to timeout");
  });

  it("ne garde jamais en cache le texte reçu quand le JSON est invalide (#173)", async () => {
    fetchSimule.mockResolvedValue(new Response("<html>texte reçu</html>"));

    const issue = await issueFluxEnCache();
    fetchSimule.mockResolvedValue(new Response("<html>texte reçu</html>"));
    const erreur = await fluxEnCache().catch((e: unknown) => e);

    expect(JSON.stringify(issue)).not.toContain("texte reçu");
    expect(raisonEchec(erreur)).toBe("JSON invalide");
  });

  it("met en cache les prévisions par emplacement avec la même durée", async () => {
    fetchSimule.mockImplementation(async () => new Response(JSON.stringify({ type: "FeatureCollection", features: [] })));

    expect(await previsionEnCache("AT1")).toBeNull();
    expect(cacheLife).toHaveBeenCalledWith(DUREE_CACHE_NHC);
  });

  it("met en cache les watches/warnings par emplacement avec la même durée", async () => {
    fetchSimule.mockImplementation(async () => new Response(JSON.stringify({ type: "FeatureCollection", features: [] })));

    expect(await watchesEnCache("AT1")).toEqual([]);
    expect(cacheLife).toHaveBeenCalledWith(DUREE_CACHE_NHC);
  });

  it("met en cache les positions prévues par emplacement avec la même durée", async () => {
    fetchSimule.mockImplementation(async () => new Response(JSON.stringify({ type: "FeatureCollection", features: [] })));

    expect(await positionsEnCache("AT1")).toBeNull();
    expect(cacheLife).toHaveBeenCalledWith(DUREE_CACHE_NHC);
  });
});
