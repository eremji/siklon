import { cleanup, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import type { MesuresLues } from "@/lib/db/mesures";
import { trouverIle } from "@/lib/iles";
import type { MesureIle } from "@/lib/mesures/maxima";
import { BlocMesures } from "./BlocMesures";

const rafale: MesureIle = {
  ileSlug: "saint-barthelemy",
  tempeteId: "AL112017",
  grandeur: "rafale",
  valeur: 50.5,
  poste: "97123005",
  horodatage: new Date("2017-09-06T08:14:00Z"),
  heureExacte: true,
  nbReleves: 36,
  nbHeures: 36,
};
const vent: MesureIle = { ...rafale, grandeur: "vent", valeur: 35.2, horodatage: new Date("2017-09-06T08:12:00Z") };
const pression: MesureIle = { ...rafale, grandeur: "pression", valeur: 917.4, horodatage: new Date("2017-09-06T10:00:00Z") };
const lues = (...mesures: MesureIle[]): MesuresLues => ({
  premiereAnnee: 1951,
  derniereAnnee: 2025,
  importeLe: new Date("2026-12-12T15:00:00Z"),
  mesures,
});
const afficher = (mesures: MesuresLues | null | "indisponible", options: { ile?: string; annee?: number; langue?: "fr" | "en"; vent?: number | null } = {}) => {
  const langue = options.langue ?? "fr";
  render(
    <BlocMesures
      langue={langue}
      ile={trouverIle(options.ile ?? "saint-barthelemy")!}
      annee={options.annee ?? 2017}
      ventAuPlusPresKt={options.vent === undefined ? 155 : options.vent}
      mesures={mesures}
    />,
  );
  return within(screen.getByRole("region", { name: langue === "fr" ? "Mesuré sur l'île" : "Measured on the island" }));
};
const valeurs = (bloc: ReturnType<typeof afficher>) => bloc.getAllByRole("definition").map((d) => d.textContent);

describe("BlocMesures", () => {
  it("est une section de la page, sans carte encadrée (refonte G, #206)", () => {
    afficher(lues(pression, vent, rafale));
    expect(screen.getByRole("region")).not.toHaveClass("bg-surface");
  });

  it("donne les trois valeurs avec leur station et leur heure locale", () => {
    const bloc = afficher(lues(pression, vent, rafale));
    expect(bloc.getAllByRole("term").map((t) => t.textContent)).toEqual([
      "Rafale maximale",
      "Vent moyen maximal, sur 10 minutes",
      "Pression minimale, au niveau de la mer",
    ]);
    const [r, v, p] = valeurs(bloc);
    expect(r).toContain("182 km/h (98 nœuds)");
    expect(r).not.toContain("incomplets");
    expect(r).toContain("Aéroport de Saint-Barthélemy, le 6 septembre à 04 h 14");
    expect(v).toContain("127 km/h (68 nœuds)");
    expect(p).toContain("917,4 hPa");
    expect(bloc.getByText(new RegExp(`à moins de ${RADIUS_WATCH_KM} km de Gustavia.*[Hh]eures locales`))).toBeInTheDocument();
  });

  it("signale une heure approchée quand la minute n'a pas été notée", () => {
    const [, , p] = valeurs(afficher(lues({ ...pression, heureExacte: false })));
    expect(p).toContain("le 6 septembre à 06 h 00, ou dans l'heure d'avant");
  });

  it("prévient quand la station n'a pas tout relevé, sans estimer ce qui manque", () => {
    const [r, , p] = valeurs(afficher(lues({ ...rafale, nbReleves: 30 }, { ...pression, nbReleves: 35 })));
    expect(r).toContain("Relevés incomplets (30 heures sur 36) : la rafale a pu être plus forte.");
    expect(p).toContain("Relevés incomplets (35 heures sur 36) : la pression a pu être plus basse.");
  });

  it("écrit « non mesurée » pour une grandeur absente", () => {
    expect(valeurs(afficher(lues(pression)))).toEqual(["Non mesurée", "Non mesuré", expect.stringContaining("917,4 hPa")]);
  });

  it("compare le vent autour du centre, donné par le NHC, à la rafale mesurée", () => {
    expect(
      afficher(lues(rafale, vent, pression)).getByText(
        "Au plus près, le vent moyen atteignait 287 km/h (155 nœuds) autour du centre, selon le NHC ; la station a mesuré une rafale de 182 km/h (98 nœuds).",
      ),
    ).toBeInTheDocument();
  });

  it("explique pourquoi une rafale peut dépasser le vent du centre, seulement si c'est le cas", () => {
    const explication = /Une rafale ne dure que quelques secondes : elle peut dépasser le vent moyen, calculé sur une minute\./;
    expect(afficher(lues(rafale), { vent: 73 }).getByText(explication)).toBeInTheDocument();
    cleanup();
    expect(afficher(lues(rafale), { vent: 155 }).queryByText(explication)).not.toBeInTheDocument();
  });

  it.each([
    ["sans rafale mesurée", lues(vent, pression), 155],
    ["sans vent connu au plus près", lues(rafale), null],
    ["sans aucune mesure", lues(), 155],
  ])("ne compare rien %s", (_, mesures, ventKt) => {
    expect(afficher(mesures, { vent: ventKt }).queryByText(/Au plus près/)).not.toBeInTheDocument();
  });

  it("cite sa source, sa licence et la date de l'import", () => {
    const bloc = afficher(lues(rafale));
    expect(
      bloc.getByText("Source : Météo-France, données climatologiques de base horaires (Licence Ouverte 2.0). Import du 12 décembre 2026."),
    ).toBeInTheDocument();
    expect(bloc.getByRole("link", { name: "Données de Météo-France sur data.gouv.fr" })).toHaveAttribute(
      "href",
      "https://www.data.gouv.fr/datasets/donnees-climatologiques-de-base-horaires",
    );
  });

  it.each([
    ["aucun relevé pendant le passage", lues(), {}, "Aucune mesure : les stations de l'île n'ont rien relevé pendant ce cyclone."],
    ["cyclone d'avant la première saison", lues(), { annee: 1928 }, "Aucune mesure : nos données couvrent les saisons 1951 à 2025."],
    ["saison pas encore importée", lues(), { annee: 2026 }, "Aucune mesure : nos données couvrent les saisons 1951 à 2025."],
    ["île non française", null, { ile: "dominique" }, "Aucune mesure : Météo-France n'a pas de station sur cette île."],
    ["import pas encore fait", null, {}, "Les mesures de Météo-France ne sont pas encore disponibles."],
    ["base en panne", "indisponible" as const, {}, "Les mesures sont momentanément indisponibles. Réessayez plus tard."],
  ])("sans mesure (%s), l'indique en une phrase", (_, mesures, options, phrase) => {
    const bloc = afficher(mesures, options);
    expect(bloc.getByText(phrase)).toBeInTheDocument();
    expect(bloc.queryByRole("definition")).not.toBeInTheDocument();
  });

  it("s'affiche en anglais", () => {
    const bloc = afficher(lues({ ...rafale, nbReleves: 30 }, pression), { langue: "en" });
    const [r, v, p] = valeurs(bloc);
    expect(r).toContain("182 km/h (98 knots)");
    expect(r).toContain("6 September at 4:14 am");
    expect(r).toContain("Incomplete readings (30 of 36 hours): the gust may have been stronger.");
    expect(v).toBe("Not measured");
    expect(p).toContain("917.4 hPa");
    expect(
      bloc.getByText(
        "At its closest, the mean wind reached 287 km/h (155 knots) around the centre, according to the NHC; the station measured a gust of 182 km/h (98 knots).",
      ),
    ).toBeInTheDocument();
  });
});
