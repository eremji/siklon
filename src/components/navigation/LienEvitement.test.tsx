import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ID_CONTENU, LienEvitement } from "./LienEvitement";

describe("lien d'évitement (US-15)", () => {
  it.each([
    ["fr", "Aller au contenu"],
    ["en", "Skip to content"],
  ] as const)("mène au contenu de la page, en %s", (langue, libelle) => {
    const html = renderToStaticMarkup(<LienEvitement langue={langue} />);
    expect(html).toContain(`href="#${ID_CONTENU}"`);
    expect(html).toContain(`>${libelle}</a>`);
  });
});
