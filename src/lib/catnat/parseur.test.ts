// @vitest-environment node
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { lireArretesCatnat, millesimeFichier } from "./parseur";

// Extrait réel de la base GASPAR (Géorisques, fichier du 2 novembre 2026) : Maria 2017, Luis et Marilyn 1995,
// plus des communes de métropole et des types non retenus.
const extrait = readFileSync(join(__dirname, "__fixtures__", "catnat_gaspar_2026-11-02.csv"), "utf8");
const ENTETE =
  "id_gaspar;code_commune;libelle_commune;num_risque_jo;lib_risque_jo;date_debut;date_fin;date_signature_arrete;date_publication_jo;date_modification";
const ligne = (champs: Partial<Record<"id" | "code" | "type" | "debut" | "fin" | "jo", string>> = {}) =>
  [
    champs.id ?? "INTE1726504A",
    champs.code ?? "97120",
    "Pointe-à-Pitre",
    champs.type ?? "ICB",
    "Inondations et/ou Coulées de Boue",
    champs.debut ?? "2017-09-18 02:00:00",
    champs.fin ?? "2017-09-19 02:00:00",
    "2017-09-22 02:00:00",
    champs.jo ?? "2017-09-24 02:00:00",
    "2022-05-24 02:00:00.000",
  ].join(";");

describe("lireArretesCatnat", () => {
  it("garde les communes des Antilles françaises et les types retenus", () => {
    const arretes = lireArretesCatnat(extrait);
    expect(arretes).toHaveLength(8);
    expect(arretes.map((a) => a.type).sort()).toEqual(["CMV", "CMV", "CMV", "ICB", "ICB", "ICB", "ICB", "VCY"]);
    expect(new Set(arretes.map((a) => a.ileSlug))).toEqual(new Set(["guadeloupe", "martinique"]));
  });

  it("lit les dates civiles, sans l'heure ajoutée par l'export", () => {
    const vents = lireArretesCatnat(extrait).find((a) => a.type === "VCY");
    expect(vents).toEqual({
      idGaspar: "INTE1730632A",
      codeCommune: "97105",
      commune: "Basse-Terre",
      ileSlug: "guadeloupe",
      type: "VCY",
      dateDebut: "2017-09-19",
      dateFin: "2017-09-19",
      dateSignature: "2017-11-28",
      datePublicationJo: "2017-11-29",
    });
  });

  it("garde les accents des noms de communes", () => {
    expect(lireArretesCatnat(extrait).map((a) => a.commune)).toContain("Pointe-à-Pitre");
  });

  it("accepte les fins de ligne Unix et une ligne vide finale", () => {
    expect(lireArretesCatnat(`${ENTETE}\n${ligne()}\n`)).toHaveLength(1);
  });

  it("refuse un fichier dont l'en-tête a changé", () => {
    expect(() => lireArretesCatnat(`id;code\n${ligne()}`)).toThrow(/en-tête/i);
  });

  it("refuse une ligne retenue mal formée, avec son numéro", () => {
    for (const fautive of [
      ligne({ id: "INTE172650" }),
      ligne({ debut: "18/09/2017" }),
      ligne({ jo: "" }),
      ligne({ debut: "2017-09-20 02:00:00" }),
      `${ligne()};en trop`,
    ]) {
      expect(() => lireArretesCatnat(`${ENTETE}\r\n${ligne()}\r\n${fautive}`), fautive).toThrow(/ligne 3/i);
    }
  });

  it("ne vérifie pas les lignes qu'il écarte", () => {
    expect(lireArretesCatnat(`${ENTETE}\n${ligne({ code: "33436", debut: "x" })}\n${ligne({ type: "MVT", jo: "" })}`)).toEqual([]);
  });
});

describe("millesimeFichier", () => {
  it("lit la date du fichier dans son nom", () => {
    expect(millesimeFichier("catnat_gaspar_2026-11-02.csv")).toBe("2026-11-02");
    expect(millesimeFichier("/tmp/gaspar/catnat_gaspar_2026-11-02.csv")).toBe("2026-11-02");
  });

  it("refuse un autre nom", () => {
    for (const nom of ["catnat.csv", "catnat_gaspar_2026-11.csv", "pprn_gaspar_2026-11-02.csv"]) {
      expect(millesimeFichier(nom)).toBeNull();
    }
  });
});
