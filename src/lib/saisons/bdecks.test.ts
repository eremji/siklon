// @vitest-environment node
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { lireSaisonProvisoire, URL_ARCHIVE_ATCF, URL_BTK } from "./bdecks";

const fixture = (nom: string) => readFileSync(new URL(`./__fixtures__/${nom}`, import.meta.url), "utf8");
const liste = (...fichiers: string[]) =>
  `<html><body><pre>${fichiers.map((f) => `<a href="${f}">${f}</a>  2026-10-22 20:36  5.0K`).join("\n")}</pre></body></html>`;

type Reponses = Record<string, { corps: string | Uint8Array; statut?: number; modifie?: string }>;

// Faux `fetch` : répond selon l'URL demandée, 404 sinon, et garde les URL demandées.
function fauxReseau(reponses: Reponses) {
  const demandees: string[] = [];
  const lire = async (url: string) => {
    demandees.push(url);
    const r = reponses[url];
    if (!r) return new Response("absent", { status: 404 });
    const corps = typeof r.corps === "string" ? r.corps : new Uint8Array(r.corps);
    return new Response(corps, { status: r.statut ?? 200, headers: r.modifie ? { "last-modified": r.modifie } : {} });
  };
  return { lire, demandees };
}

const maintenant = () => new Date("2026-12-07T15:00:00Z");

describe("lireSaisonProvisoire", () => {
  it("lit les b-decks de l'Atlantique de la saison dans le répertoire btk", async () => {
    const { lire, demandees } = fauxReseau({
      [URL_BTK]: { corps: liste("cphc/", "bal042026.dat", "bal092026.dat", "bep012026.dat", "bal012025.dat") },
      [`${URL_BTK}bal042026.dat`]: { corps: fixture("bal042026.dat"), modifie: "Mon, 31 Aug 2026 12:42:28 GMT" },
      [`${URL_BTK}bal092026.dat`]: { corps: fixture("bal092026.dat"), modifie: "Sun, 11 Oct 2026 14:59:00 GMT" },
    });
    const saison = await lireSaisonProvisoire(2026, { lire, maintenant });
    expect(saison.tempetes.map((t) => t.nom)).toEqual(["DOLLY", "ISAIAS"]);
    expect(saison).toMatchObject({ annee: 2026, rejetes: 0, luLe: "2026-12-07T15:00:00.000Z" });
    expect(saison.misAJourLe).toBe("2026-10-11T14:59:00.000Z");
    expect(demandees).not.toContain(`${URL_BTK}bep012026.dat`);
  });

  it("passe aux archives compressées quand la saison a quitté btk", async () => {
    const { lire } = fauxReseau({
      [URL_BTK]: { corps: liste("bal012027.dat") },
      [`${URL_ARCHIVE_ATCF}2026/`]: { corps: liste("bal102026.dat.gz", "bal102026.com.gz") },
      [`${URL_ARCHIVE_ATCF}2026/bal102026.dat.gz`]: { corps: gzipSync(fixture("bal102026.dat")) },
    });
    const saison = await lireSaisonProvisoire(2026, { lire, maintenant });
    expect(saison.tempetes.map((t) => t.nom)).toEqual(["JOSEPHINE"]);
    expect(saison.misAJourLe).toBeNull();
  });

  it("donne une saison vide quand aucun fichier n'existe encore", async () => {
    const { lire } = fauxReseau({ [URL_BTK]: { corps: liste("bal102026.dat") } });
    const saison = await lireSaisonProvisoire(2027, { lire, maintenant });
    expect(saison.tempetes).toEqual([]);
  });

  it("écarte et compte un fichier invalide sans perdre les autres", async () => {
    const { lire } = fauxReseau({
      [URL_BTK]: { corps: liste("bal042026.dat", "bal052026.dat") },
      [`${URL_BTK}bal042026.dat`]: { corps: fixture("bal042026.dat") },
      [`${URL_BTK}bal052026.dat`]: { corps: "<html>erreur</html>" },
    });
    const saison = await lireSaisonProvisoire(2026, { lire, maintenant });
    expect(saison.tempetes.map((t) => t.nom)).toEqual(["DOLLY"]);
    expect(saison.rejetes).toBe(1);
  });

  it("rejette quand le NHC répond en erreur, pour ne pas mettre une saison incomplète en cache", async () => {
    const { lire } = fauxReseau({
      [URL_BTK]: { corps: liste("bal042026.dat", "bal092026.dat") },
      [`${URL_BTK}bal042026.dat`]: { corps: fixture("bal042026.dat") },
      [`${URL_BTK}bal092026.dat`]: { corps: "", statut: 503 },
    });
    await expect(lireSaisonProvisoire(2026, { lire, maintenant })).rejects.toThrow("HTTP 503");
    const indisponible = fauxReseau({});
    await expect(lireSaisonProvisoire(2026, { lire: indisponible.lire, maintenant })).rejects.toThrow("HTTP 404");
  });
});
