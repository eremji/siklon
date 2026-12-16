import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import type { Changement, FiltreFil } from "@/lib/fil/changements";
import { type Ile, trouverIle } from "@/lib/iles";
import { FilAlertes, type SystemeDuFil } from "./FilAlertes";

// US-29 (#202), livraison 2 : l'onglet Alertes, le fil complet de ce qui a changé et ses filtres.
const changement = (c: Pick<Changement, "ile" | "source" | "niveau" | "heure" | "systemeId">): Changement => ({
  id: `${c.ile} ${c.source} ${c.niveau} debut ${c.heure}`,
  sorte: "debut",
  ...c,
});
const orange = changement({ ile: "guadeloupe", source: "meteo-france", niveau: "orange", heure: "2026-12-04T10:00:00.000Z", systemeId: "al112026" });
const veille = changement({ ile: "dominique", source: "nhc", niveau: "HWA", heure: "2026-12-04T04:00:00.000Z", systemeId: "al112026" });
const jaune = changement({ ile: "guadeloupe", source: "meteo-france", niveau: "jaune", heure: "2026-11-02T10:00:00.000Z", systemeId: null });
const ancienne = changement({ ile: "dominique", source: "nhc", niveau: "TWA", heure: "2026-09-01T10:00:00.000Z", systemeId: "al052026" });
const tous = [orange, veille, jaune, ancienne];

const ile = (slug: string) => trouverIle(slug) as Ile;
const SYSTEMES: SystemeDuFil[] = [
  { id: "al112026", nom: "Ouragan Kyle (cat. 4)" },
  { id: "al052026", nom: "AL052026" },
];

function rendre({
  iles = [ile("guadeloupe"), ile("dominique")],
  changements = tous,
  filtre = { sorte: "tout" },
  langue = "fr",
  systemes = SYSTEMES,
  horsSuivi,
}: {
  iles?: Ile[];
  changements?: Changement[] | null;
  filtre?: FiltreFil;
  langue?: "fr" | "en";
  systemes?: SystemeDuFil[];
  horsSuivi?: Ile;
} = {}) {
  return render(
    <FournisseurLangue langue={langue}>
      <FilAlertes iles={iles} systemes={systemes} changements={changements} filtre={filtre} langue={langue} horsSuivi={horsSuivi} />
    </FournisseurLangue>,
  );
}

const lignes = () => within(screen.getByRole("list", { name: /^(Changements|Changes)$/ })).getAllByRole("listitem");

describe("FilAlertes", () => {
  it("montre tout le fil, du plus récent au plus ancien, sans limite", () => {
    rendre();
    expect(lignes().map((ligne) => ligne.textContent)).toEqual([
      expect.stringMatching(/^Guadeloupe en vigilance orange/),
      expect.stringMatching(/^Dominique : veille d'ouragan/),
      expect.stringMatching(/^Guadeloupe en vigilance jaune/),
      expect.stringMatching(/^Dominique : veille de tempête tropicale/),
    ]);
    expect(screen.getByText("Heures : heure des Antilles françaises.")).toBeInTheDocument();
  });

  it("propose Tout, chaque île suivie et chaque système du fil ; le filtre en cours est marqué", () => {
    rendre();
    const filtres = within(screen.getByRole("navigation", { name: "Filtrer le fil" })).getAllByRole("link");
    expect(filtres.map((lien) => [lien.textContent, lien.getAttribute("href")])).toEqual([
      ["Tout", "/fr/alertes"],
      ["Guadeloupe", "/fr/alertes?ile=guadeloupe"],
      ["Dominique", "/fr/alertes?ile=dominique"],
      ["Ouragan Kyle (cat. 4)", "/fr/alertes?systeme=al112026"],
      ["AL052026", "/fr/alertes?systeme=al052026"],
    ]);
    expect(screen.getByRole("link", { name: "Tout" })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("link", { name: "Guadeloupe" })).not.toHaveAttribute("aria-current");
  });

  it("filtré par île : seulement ses changements", () => {
    rendre({ filtre: { sorte: "ile", ile: "dominique" } });
    expect(lignes()).toHaveLength(2);
    expect(lignes().every((ligne) => ligne.textContent?.startsWith("Dominique"))).toBe(true);
    expect(screen.getByRole("link", { name: "Dominique" })).toHaveAttribute("aria-current", "true");
  });

  it("filtré par système : seulement les changements qui lui sont rattachés", () => {
    rendre({ filtre: { sorte: "systeme", systemeId: "al112026" } });
    expect(lignes()).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Ouragan Kyle (cat. 4)" })).toHaveAttribute("aria-current", "true");
  });

  it("une seule île : pas de filtre par île, qui répéterait Tout", () => {
    rendre({ iles: [ile("guadeloupe")], changements: [orange, jaune], systemes: SYSTEMES.slice(0, 1) });
    const filtres = within(screen.getByRole("navigation", { name: "Filtrer le fil" })).getAllByRole("link");
    expect(filtres.map((lien) => lien.textContent)).toEqual(["Tout", "Ouragan Kyle (cat. 4)"]);
  });

  it("aucun changement enregistré : le dit, sans filtre ni liste", () => {
    rendre({ changements: [] });
    expect(screen.getByText("Aucun changement enregistré pour vos îles.")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Filtrer le fil" })).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("historique illisible : le dit, sans rien inventer", () => {
    rendre({ changements: null });
    expect(screen.getByText("L'historique des alertes est momentanément indisponible.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).toBeNull();
  });

  it("sans île suivie ni île choisie : invite à choisir son île sur l'accueil", () => {
    rendre({ iles: [], changements: [] });
    expect(screen.getByText("Choisissez votre île sur l'accueil pour suivre ce qui change pour elle.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Choisir mon île" })).toHaveAttribute("href", "/fr");
  });

  it("en anglais", () => {
    rendre({ langue: "en" });
    expect(screen.getByRole("navigation", { name: "Filter the feed" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute("href", "/en/alertes");
    expect(lignes()[0]).toHaveTextContent(/^Guadeloupe: orange vigilance/);
  });
});

// Décision du porteur (2026-12-16, #206) : l'onglet affiche aussi le fil d'une île demandée par l'adresse
// sans être suivie (lien « Fil des alertes » d'une autre île, ancienne page alerte redirigée).
describe("FilAlertes, île demandée sans être suivie", () => {
  const martinique = ile("martinique");
  const mq = changement({ ile: "martinique", source: "meteo-france", niveau: "jaune", heure: "2026-12-04T08:00:00.000Z", systemeId: null });

  it("ajoute sa pastille en dernier, déjà choisie, et dit qu'elle n'est pas suivie", () => {
    rendre({
      iles: [ile("guadeloupe"), martinique],
      changements: [orange, mq, jaune],
      filtre: { sorte: "ile", ile: "martinique" },
      systemes: [],
      horsSuivi: martinique,
    });
    const pastilles = within(screen.getByRole("navigation", { name: "Filtrer le fil" })).getAllByRole("link");
    expect(pastilles.map((lien) => lien.textContent)).toEqual(["Tout", "Guadeloupe", "Martinique"]);
    expect(pastilles[2]).toHaveAttribute("aria-current", "true");
    expect(pastilles[2]).toHaveAttribute("href", "/fr/alertes?ile=martinique");
    expect(screen.getByText("Vous ne suivez pas la Martinique.")).toBeInTheDocument();
    expect(lignes()).toHaveLength(1);
  });

  it("montre sa pastille même quand elle est la seule île du fil (sans compte ni île choisie)", () => {
    rendre({ iles: [martinique], changements: [mq], filtre: { sorte: "ile", ile: "martinique" }, systemes: [], horsSuivi: martinique });
    const pastilles = within(screen.getByRole("navigation", { name: "Filtrer le fil" })).getAllByRole("link");
    expect(pastilles.map((lien) => lien.textContent)).toEqual(["Tout", "Martinique"]);
    expect(screen.getByText("Vous ne suivez pas la Martinique.")).toBeInTheDocument();
  });

  it("le dit aussi quand l'île n'a aucun changement enregistré", () => {
    rendre({ iles: [martinique], changements: [], filtre: { sorte: "ile", ile: "martinique" }, systemes: [], horsSuivi: martinique });
    expect(screen.getByText("Vous ne suivez pas la Martinique.")).toBeInTheDocument();
  });

  it.each([
    ["saint-martin", "fr", "Vous ne suivez pas Saint-Martin."],
    ["republique-dominicaine", "fr", "Vous ne suivez pas la République dominicaine."],
    ["martinique", "en", "You don't follow Martinique."],
    ["republique-dominicaine", "en", "You don't follow the Dominican Republic."],
  ] as const)("nomme %s en %s avec le bon article", (slug, langue, phrase) => {
    rendre({ iles: [ile(slug)], changements: [], filtre: { sorte: "ile", ile: slug }, systemes: [], horsSuivi: ile(slug), langue });
    expect(screen.getByText(phrase)).toBeInTheDocument();
  });
});
