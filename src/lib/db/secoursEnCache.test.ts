// @vitest-environment node
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const cacheLife = vi.fn();
vi.mock("next/cache", () => ({ cacheLife }));
const baseLecture = { query: vi.fn() };
vi.mock("./pool", () => ({ connexion: () => baseLecture }));

const { DUREE_CACHE_SECOURS, derniereLectureEnCache } = await import("./secoursEnCache");

describe("cache partagé des lectures de secours (#171)", () => {
  afterEach(() => {
    cacheLife.mockReset();
    baseLecture.query.mockReset();
  });

  it("relit la base au plus une fois par minute pour chaque source", () => {
    expect(DUREE_CACHE_SECOURS.revalidate).toBe(60);
    expect(DUREE_CACHE_SECOURS.stale).toBe(60);
  });

  it("est partagé entre instances : « use cache: remote », jamais « use cache » seul qui ne persiste pas sur Vercel", () => {
    const source = readFileSync(new URL("./secoursEnCache.ts", import.meta.url), "utf8");

    expect(source).toContain('"use cache: remote";');
    expect(source).not.toMatch(/"use cache";/);
  });

  it("rend la dernière lecture de la source demandée, mise en cache avec cette durée", async () => {
    baseLecture.query.mockResolvedValue({
      rows: [{ contenu: { niveau: "orange" }, lu_le: new Date("2026-09-10T15:00:00.000Z") }],
    });

    const lecture = await derniereLectureEnCache("vigilance:CDPV85TFFF");

    expect(baseLecture.query).toHaveBeenCalledWith(expect.any(String), ["vigilance:CDPV85TFFF"]);
    expect(cacheLife).toHaveBeenCalledWith(DUREE_CACHE_SECOURS);
    expect(lecture).toEqual({ contenu: { niveau: "orange" }, luLe: "2026-09-10T15:00:00.000Z" });
  });

  it("rend null quand la source n'a jamais été lue", async () => {
    baseLecture.query.mockResolvedValue({ rows: [] });

    expect(await derniereLectureEnCache("nhc-systemes")).toBeNull();
  });

  it("rejette quand la base ne répond pas, pour que l'échec ne soit pas mis en cache", async () => {
    baseLecture.query.mockRejectedValue(new Error("max clients reached"));

    await expect(derniereLectureEnCache("positions:al112026")).rejects.toThrow("max clients reached");
  });
});
