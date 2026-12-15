// @vitest-environment node
import { describe, expect, it } from "vitest";
import { ILES, trouverIle } from "../iles";
import { ileCatnat, ileDeCommune, TYPES_CATNAT } from "./referentiel";

describe("ileDeCommune", () => {
  it("rattache une commune à son île par son code INSEE", () => {
    expect(ileDeCommune("97101")).toBe("guadeloupe");
    expect(ileDeCommune("97134")).toBe("guadeloupe");
    expect(ileDeCommune("97209")).toBe("martinique");
    expect(ileDeCommune("97701")).toBe("saint-barthelemy");
    expect(ileDeCommune("97801")).toBe("saint-martin");
  });

  it("reconnaît les anciens codes de Saint-Barthélemy et Saint-Martin, alors communes de Guadeloupe", () => {
    expect(ileDeCommune("97123")).toBe("saint-barthelemy");
    expect(ileDeCommune("97127")).toBe("saint-martin");
  });

  it("ignore les autres communes", () => {
    for (const code of ["33436", "97411", "97302", "2A004", "9710", "971011", ""]) expect(ileDeCommune(code)).toBeNull();
  });

  it("ne rattache qu'à des îles du référentiel", () => {
    const slugs = ILES.map((i) => i.slug);
    for (const code of ["97101", "97201", "97701", "97801"]) expect(slugs).toContain(ileDeCommune(code));
  });
});

describe("ileCatnat", () => {
  it("vaut vrai pour les îles françaises seulement", () => {
    const francaises = ILES.filter((i) => ileCatnat(i)).map((i) => i.slug);
    expect(francaises.sort()).toEqual(["guadeloupe", "martinique", "saint-barthelemy", "saint-martin"]);
    expect(ileCatnat(trouverIle("dominique")!)).toBe(false);
  });
});

describe("TYPES_CATNAT", () => {
  it("retient les vents cycloniques, les vagues et les inondations (SPEC.md)", () => {
    expect(TYPES_CATNAT).toEqual(["VCY", "CMV", "ICB"]);
  });
});
