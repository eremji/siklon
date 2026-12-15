import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { ArreteCatnat } from "@/lib/catnat/parseur";
import type { PeriodeLocale } from "@/lib/catnat/rapprochement";
import { DELAI_DECLARATION_CATNAT_JOURS, RADIUS_WATCH_KM } from "@/lib/constantes";
import type { ArretesLus } from "@/lib/db/catnat";
import { trouverIle } from "@/lib/iles";
import { BlocCatnat } from "./BlocCatnat";

afterEach(cleanup);

const vagues: ArreteCatnat = {
  idGaspar: "INTE1726504A",
  codeCommune: "97120",
  commune: "Pointe-à-Pitre",
  ileSlug: "guadeloupe",
  type: "CMV",
  dateDebut: "2017-09-18",
  dateFin: "2017-09-19",
  dateSignature: "2017-09-22",
  datePublicationJo: "2017-09-24",
};
const inondations: ArreteCatnat = { ...vagues, type: "ICB" };
const inondationsAbymes: ArreteCatnat = { ...inondations, codeCommune: "97101", commune: "Les Abymes" };
const vents: ArreteCatnat = {
  ...vagues,
  idGaspar: "INTE1730632A",
  codeCommune: "97105",
  commune: "Basse-Terre",
  type: "VCY",
  dateDebut: "2017-09-19",
  dateSignature: "2017-11-28",
  datePublicationJo: "2017-11-29",
};
const lus = (...arretes: ArreteCatnat[]): ArretesLus => ({
  fichier: "catnat_gaspar_2026-11-02.csv",
  millesime: "2026-11-02",
  iles: ["guadeloupe", "martinique"],
  premierEvenement: "1990-06-01",
  importeLe: new Date("2026-12-15T10:00:00Z"),
  arretes,
});
const MARIA: PeriodeLocale = { debut: "2017-09-17", fin: "2017-09-19" };

const afficher = (
  arretes: ArretesLus | null | "indisponible",
  options: { ile?: string; periode?: PeriodeLocale | null; langue?: "fr" | "en" } = {},
) => {
  const langue = options.langue ?? "fr";
  const { container } = render(
    <BlocCatnat
      langue={langue}
      ile={trouverIle(options.ile ?? "guadeloupe")!}
      periode={options.periode === undefined ? MARIA : options.periode}
      arretes={arretes}
    />,
  );
  const region = screen.queryByRole("region", { name: langue === "fr" ? "Catastrophe naturelle" : "Natural disaster" });
  return { container, region, bloc: region ? within(region) : null };
};

describe("BlocCatnat", () => {
  it("est une section de la page, sans carte encadrée (refonte G, #206)", () => {
    afficher(lus(inondations));
    expect(screen.getByRole("region")).not.toHaveClass("bg-surface");
  });

  it("liste les communes reconnues, par arrêté et par type, avec la date de publication au JO", () => {
    const { bloc } = afficher(lus(inondations, vagues, inondationsAbymes, vents));
    expect(
      bloc!.getByText(
        "Communes reconnues en état de catastrophe naturelle pour un événement survenu du 17 au 19 septembre 2017, pendant le passage du cyclone :",
      ),
    ).toBeTruthy();
    const arretes = bloc!.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(arretes).toEqual([
      "Arrêté du 22 septembre 2017, publié au Journal officiel le 24 septembre 2017",
      "Arrêté du 28 novembre 2017, publié au Journal officiel le 29 novembre 2017",
    ]);
    const types = bloc!.getAllByRole("listitem").map((li) => li.textContent);
    expect(types).toEqual([
      "Chocs mécaniques liés à l'action des vagues : Pointe-à-Pitre",
      "Inondations et coulées de boue : Les Abymes, Pointe-à-Pitre",
      "Vents cycloniques : Basse-Terre",
    ]);
  });

  it("écrit un passage d'un seul jour sans « du … au »", () => {
    const { bloc } = afficher(lus(vents), { periode: { debut: "2017-09-19", fin: "2017-09-19" } });
    expect(bloc!.getByText(/pour un événement survenu le 19 septembre 2017, pendant/)).toBeTruthy();
  });

  it("ne répète le mois et l'année que s'ils changent", () => {
    for (const [periode, mots] of [
      [{ debut: "2017-09-30", fin: "2017-10-02" }, "du 30 septembre au 2 octobre 2017"],
      [{ debut: "1999-12-31", fin: "2000-01-01" }, "du 31 décembre 1999 au 1 janvier 2000"],
    ] as const) {
      const { bloc } = afficher(lus(vents), { periode });
      expect(bloc!.getByText(new RegExp(`survenu ${mots}, pendant`))).toBeTruthy();
      cleanup();
    }
  });

  it("rappelle de déclarer le sinistre à l'assureur, avec le délai et la page officielle", () => {
    const { bloc } = afficher(lus(vagues));
    expect(
      bloc!.getByText(
        `Si votre commune est reconnue, déclarez le sinistre à votre assureur au plus tard ${DELAI_DECLARATION_CATNAT_JOURS} jours après la publication de l'arrêté au Journal officiel.`,
      ),
    ).toBeTruthy();
    const lien = bloc!.getByRole("link", { name: /Indemnisation d'une catastrophe naturelle/ });
    expect(lien.getAttribute("href")).toBe("https://www.service-public.gouv.fr/particuliers/vosdroits/F3076");
  });

  it("cite la source et la date du fichier", () => {
    const { bloc } = afficher(lus(vagues));
    expect(
      bloc!.getByText(
        "Source : base GASPAR, ministère de la Transition écologique (Licence Ouverte 2.0). Fichier du 2 novembre 2026.",
      ),
    ).toBeTruthy();
    expect(bloc!.getByRole("link", { name: /GASPAR/ }).getAttribute("href")).toMatch(/^https:\/\/www\.data\.gouv\.fr\//);
  });

  it("sans arrêté connu, le dit et prévient que la reconnaissance peut prendre des semaines", () => {
    const { bloc } = afficher(lus());
    expect(
      bloc!.getByText(
        "Aucun arrêté de catastrophe naturelle connu pour les communes de l'île pendant ce passage. La reconnaissance peut arriver plusieurs semaines après l'événement.",
      ),
    ).toBeTruthy();
    expect(bloc!.queryAllByRole("heading", { level: 3 })).toHaveLength(0);
    expect(bloc!.getByText(/déclarez le sinistre/)).toBeTruthy();
    expect(bloc!.getByText(/Fichier du 2 novembre 2026/)).toBeTruthy();
  });

  it("avant le premier arrêté de la base, dit que la base ne remonte pas si loin", () => {
    const { bloc } = afficher(lus(), { periode: { debut: "1989-09-16", fin: "1989-09-18" } });
    expect(bloc!.getByText("La base GASPAR ne recense aucun arrêté avant 1990.")).toBeTruthy();
    expect(bloc!.queryByText(/Aucun arrêté de catastrophe naturelle connu/)).toBeNull();
  });

  it("pour une île française absente du fichier, dit que la base ne la couvre pas", () => {
    const { bloc } = afficher(lus(), { ile: "saint-martin" });
    expect(bloc!.getByText("La base GASPAR ne recense pas les arrêtés de Saint-Martin.")).toBeTruthy();
    expect(bloc!.queryByText(/Aucun arrêté de catastrophe naturelle connu/)).toBeNull();
    expect(bloc!.getByText(/déclarez le sinistre/)).toBeTruthy();
  });

  it("si le centre n'est pas passé assez près, le dit, même sans arrêtés lus", () => {
    const { bloc } = afficher(null, { periode: null });
    expect(
      bloc!.getByText(`Le centre n'est pas passé à moins de ${RADIUS_WATCH_KM} km de Pointe-à-Pitre : aucun arrêté n'est rapproché de ce cyclone.`),
    ).toBeTruthy();
  });

  it("distingue l'absence d'import et la panne de lecture, sans citer de fichier", () => {
    expect(afficher(null).bloc!.getByText("Les arrêtés de catastrophe naturelle ne sont pas encore disponibles.")).toBeTruthy();
    cleanup();
    const { bloc } = afficher("indisponible");
    expect(bloc!.getByText("Les arrêtés sont momentanément indisponibles. Réessayez plus tard.")).toBeTruthy();
    expect(bloc!.queryByText(/Fichier du/)).toBeNull();
  });

  it("n'affiche rien pour une île non française", () => {
    const { container, region } = afficher(lus(vagues), { ile: "dominique" });
    expect(region).toBeNull();
    expect(container.innerHTML).toBe("");
  });

  it("existe en anglais", () => {
    const { bloc } = afficher(lus(vagues, vents), { langue: "en" });
    expect(bloc!.getAllByRole("heading", { level: 3 })[0].textContent).toBe(
      "Order of 22 September 2017, published in the Journal officiel on 24 September 2017",
    );
    expect(bloc!.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Wave impact: Pointe-à-Pitre",
      "Cyclonic winds: Basse-Terre",
    ]);
  });
});
