import { describe, expect, it } from "vitest";
import { avecFuseau, heureIle } from "./heureIle";
import { trouverIle } from "./iles";

const ile = (slug: string) => trouverIle(slug)!;
const BULLETIN = "2026-12-16T20:42:00.000Z";
const MEME_JOUR = new Date("2026-12-16T20:51:00.000Z");
const LENDEMAIN = new Date("2026-12-17T12:00:00.000Z");

describe("heure de l'île, avec son fuseau (US-35)", () => {
  it("suit l'heure du nom de l'île dont c'est l'heure", () => {
    expect(heureIle(BULLETIN, ile("guadeloupe"), "fr", MEME_JOUR)).toBe("16 h 42, heure de la Guadeloupe");
    expect(heureIle(BULLETIN, ile("guadeloupe"), "en", MEME_JOUR)).toBe("4:42 pm Guadeloupe time");
  });

  it("ajoute la date quand le bulletin n'est pas du jour, à l'heure de l'île", () => {
    expect(heureIle(BULLETIN, ile("guadeloupe"), "fr", LENDEMAIN)).toBe("16 décembre à 16 h 42, heure de la Guadeloupe");
    expect(heureIle(BULLETIN, ile("guadeloupe"), "en", LENDEMAIN)).toBe("16 December at 4:42 pm Guadeloupe time");
    // 03 h 30 UTC le 17 : encore le 16 au soir en Guadeloupe.
    expect(heureIle(BULLETIN, ile("guadeloupe"), "fr", new Date("2026-12-17T03:30:00.000Z"))).toBe(
      "16 h 42, heure de la Guadeloupe",
    );
  });

  it.each([
    ["saint-martin", "heure de Saint-Martin", "Saint Martin time"],
    ["haiti", "heure d'Haïti", "Haiti time"],
    ["barbade", "heure de la Barbade", "Barbados time"],
    ["porto-rico", "heure de Porto Rico", "Puerto Rico time"],
    ["republique-dominicaine", "heure de la République dominicaine", "Dominican Republic time"],
  ])("accorde l'article : %s", (slug, fr, en) => {
    expect(avecFuseau("16 h 42", ile(slug), "fr")).toBe(`16 h 42, ${fr}`);
    expect(avecFuseau("4:42 pm", ile(slug), "en")).toBe(`4:42 pm ${en}`);
  });
});
