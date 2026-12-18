import { renderToReadableStream } from "react-dom/server.edge";
import { describe, expect, it, vi } from "vitest";

const racine = vi.hoisted(() => ({ langue: "fr" }));
vi.mock("next/root-params", () => ({ langue: async () => racine.langue }));
// Lecture du flux NHC (serveur seulement) : couverte par ses propres tests et par les e2e.
vi.mock("@/lib/nhc/lecture", () => ({ fluxNhc: vi.fn(), positionsNhc: vi.fn() }));
// Lecture de l'alerte de l'île pour le partage (US-21), serveur seulement : couverte par les e2e.
vi.mock("@/lib/partage/chargement", () => ({ chargerEnTeteIle: vi.fn(), chargerPartageIle: vi.fn(), fixturesDemandees: vi.fn() }));

// Jamais résolue : les lectures à la requête restent sous leur repli de chargement.
vi.mock("next/server", () => ({ connection: () => new Promise(() => {}) }));

import PageIle, { generateMetadata } from "./page";

const params = (ile: string) => ({ params: Promise.resolve({ langue: racine.langue, ile }) });

describe("page d'une île", () => {
  it.each([
    ["fr", "dominique", "Dominique : menaces en cours · Siklon"],
    ["en", "dominique", "Dominica: current threats · Siklon"],
    ["fr", "atlantide", "Île introuvable · Siklon"],
    ["en", "atlantide", "Island not found · Siklon"],
  ])("donne le titre de l'onglet en %s pour « %s »", async (langue, ile, titre) => {
    racine.langue = langue;
    expect(await generateMetadata(params(ile) as Parameters<typeof generateMetadata>[0])).toEqual({ title: titre });
  });
});

// Premiers morceaux du HTML envoyé, jusqu'au premier titre.
async function htmlJusquAuTitre(ile: string) {
  const arret = new AbortController();
  const flux = await renderToReadableStream(await PageIle(params(ile) as Parameters<typeof PageIle>[0]), {
    signal: arret.signal,
    onError: () => {},
  });
  const lecteur = flux.getReader();
  const decodeur = new TextDecoder();
  let html = "";
  while (!html.includes("</h1>")) {
    const { done, value } = await lecteur.read();
    if (done) break;
    html += decodeur.decode(value, { stream: true });
  }
  arret.abort();
  await lecteur.cancel().catch(() => {});
  return html;
}

describe("page d'une île pendant le chargement de son en-tête", () => {
  it("affiche déjà le nom de l'île, en titre d'écran G (#206)", async () => {
    racine.langue = "fr";
    const [titre, classes, nom] = (await htmlJusquAuTitre("guadeloupe")).match(/<h1 class="([^"]*)">([^<]*)<\/h1>/) ?? [];
    expect(titre).toBeDefined();
    expect(nom).toBe("Guadeloupe");
    expect(classes!.split(" ")).toEqual(expect.arrayContaining(["font-extrabold", "text-[32px]"]));
  });
});
