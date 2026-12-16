import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ratioContraste } from "./contraste";

describe("ratioContraste", () => {
  it("noir sur blanc : 21:1, quel que soit l'ordre", () => {
    expect(ratioContraste("#000000", "#FFFFFF")).toBeCloseTo(21, 5);
    expect(ratioContraste("#FFFFFF", "#000000")).toBeCloseTo(21, 5);
  });

  it("même couleur : 1:1", () => {
    expect(ratioContraste("#0E5E6F", "#0E5E6F")).toBeCloseTo(1, 5);
  });

  it("retrouve les contrastes annoncés par DESIGN.md", () => {
    // Blanc sur Lagon 7,4:1 ; --text sur --bg clair 14:1.
    expect(ratioContraste("#FFFFFF", "#0E5E6F")).toBeCloseTo(7.4, 1);
    expect(ratioContraste("#10292E", "#F2F7F6")).toBeCloseTo(14, 0);
  });

  it("refuse une couleur qui n'est pas en #RRGGBB", () => {
    expect(() => ratioContraste("rouge", "#FFFFFF")).toThrow();
  });
});

/** Jetons de globals.css : le premier bloc (:root, clair) et le bloc sombre forcé ([data-theme="dark"]). */
function jetons(): Record<"clair" | "sombre", Record<string, string>> {
  const css = readFileSync(join(process.cwd(), "src/app/[langue]/globals.css"), "utf8");
  const lire = (bloc: string) =>
    Object.fromEntries([...bloc.matchAll(/--([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})/g)].map(([, nom, valeur]) => [nom, valeur]));
  const clair = lire(css.slice(css.indexOf(":root {"), css.indexOf("}", css.indexOf(":root {"))));
  const debutSombre = css.indexOf(':root[data-theme="dark"]');
  const sombre = { ...clair, ...lire(css.slice(debutSombre, css.indexOf("}", debutSombre))) };
  return { clair, sombre };
}

// Paires de couleurs de la proposition d'écran d'accueil (US-07c) : texte 4,5:1, graphisme 3:1 (US-15).
const PAIRES_TEXTE: [texte: string, fond: string][] = [
  ["text", "bg"],
  ["text", "surface"],
  ["text-2", "surface"],
  ["text", "soft"],
  ["text-2", "soft"],
  ["accent", "surface"],
  ["accent", "bg"],
  ["on-accent", "accent"],
  ["header-text", "header"],
  ["danger-text", "surface"],
  ["text", "danger-soft"],
];
const PAIRES_GRAPHISME: [trait: string, fond: string][] = [
  ["accent", "soft"],
  ["field", "surface"],
  ["field", "bg"],
  ["map-land", "map-sea"],
  ["map-land-hi", "map-sea"],
  // Historique (#206) : tracé à l'encre sur la mer et sur les terres, points d'ouragan et autres points sur la mer
  // (leur liseré couleur mer les détache des terres), barres et repère de la saison à risque sur --bg.
  ["text", "map-sea"],
  ["text", "map-land"],
  ["danger", "map-sea"],
  ["text-2", "map-sea"],
  ["text-2", "bg"],
  // Carte de la fiche d'un système (#206) : cône rouge et trajectoire à l'encre sur leur halo --surface,
  // contour des pastilles (rouge ou Lagon) sur leur liseré couleur mer.
  ["danger", "surface"],
  ["text", "surface"],
  ["accent", "map-sea"],
];

describe.each(["clair", "sombre"] as const)("jetons du thème %s", (theme) => {
  const valeurs = jetons()[theme];

  it.each(PAIRES_TEXTE)("texte --%s sur --%s : AA (4,5:1)", (texte, fond) => {
    expect(ratioContraste(valeurs[texte], valeurs[fond])).toBeGreaterThanOrEqual(4.5);
  });

  it.each(PAIRES_GRAPHISME)("trait --%s sur --%s : 3:1", (trait, fond) => {
    expect(ratioContraste(valeurs[trait], valeurs[fond])).toBeGreaterThanOrEqual(3);
  });
});

// Refonte G (#196) : le sombre devient « Veilleuse », noir pur et texte blanc cassé.
describe("thème Veilleuse", () => {
  const { sombre } = jetons();

  it("a un fond noir pur et un texte blanc cassé", () => {
    expect(sombre.bg).toBe("#000000");
    expect(sombre.text).toBe("#EEF0EC");
  });

  it("n'a plus le bleu-vert de l'ancien thème sombre", () => {
    expect(Object.values(sombre)).not.toContain("#12303A");
    expect(Object.values(sombre)).not.toContain("#0B1F24");
  });

  it("est le même qu'il suive le téléphone ou qu'il soit choisi", () => {
    const css = readFileSync(join(process.cwd(), "src/app/[langue]/globals.css"), "utf8");
    const bloc = (debut: string) => {
      const i = css.indexOf(debut);
      return css.slice(css.indexOf("{", i) + 1, css.indexOf("}", i)).replace(/\s+/g, " ").trim();
    };
    expect(bloc(':root:not([data-theme="light"])')).toBe(bloc(':root[data-theme="dark"]'));
  });
});
