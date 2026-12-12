// @vitest-environment node
import { describe, expect, it } from "vitest";
import { verifierFichiers } from "./fichiers";

const G = ["H_971_1980-1989.csv.gz", "H_971_1990-1999.csv.gz", "H_971_previous-2000-2004.csv.gz", "H_971_latest-2005-2006.csv.gz"];
const M = G.map((n) => n.replace("971", "972"));

describe("verifierFichiers", () => {
  it("donne la période couverte par les deux départements", () => {
    expect(verifierFichiers([...G, "H_972_1970-1979.csv.gz", ...M])).toEqual({ ok: true, premiereAnnee: 1980, derniereAnnee: 2006 });
    expect(verifierFichiers(["H_971_1950-2005.csv", "H_972_1950-2005.csv"])).toMatchObject({ ok: true, premiereAnnee: 1950 });
  });

  it("refuse une période manquante ou en double : « sans mesure » serait faux", () => {
    expect(verifierFichiers([G[0], G[2], G[3], ...M])).toMatchObject({ ok: false, erreurs: [expect.stringContaining("971")] });
    expect(verifierFichiers([...G, G[1].replace(".gz", ""), ...M])).toMatchObject({ ok: false });
  });

  it("refuse un département absent ou un nom inattendu", () => {
    expect(verifierFichiers(G)).toMatchObject({ ok: false, erreurs: [expect.stringContaining("972")] });
    expect(verifierFichiers([...G, ...M, "notes.csv"])).toMatchObject({ ok: false, erreurs: [expect.stringContaining("notes.csv")] });
  });
});
