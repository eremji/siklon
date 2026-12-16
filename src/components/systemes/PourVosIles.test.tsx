import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { trouverIle } from "@/lib/iles";
import points from "@/lib/nhc/__fixtures__/prevision-at1-points.json";
import { lirePositionsPrevues } from "@/lib/nhc/positions";
import type { SystemeActif } from "@/lib/nhc/systemes";
import type { AlerteIle } from "@/lib/partage/ile";
import type { Niveau } from "@/lib/vigilance/niveaux";
import { PourVosIles } from "./PourVosIles";

// US-27 (#200), livraison 2 : sur la fiche d'un système, « Pour vos îles ». Une île suivie : la
// chronologie en mots de ce système (US-25) ; plusieurs : une ligne par île, classées par gravité.
const guadeloupe = trouverIle("guadeloupe")!;
const martinique = trouverIle("martinique")!;
const saintMartin = trouverIle("saint-martin")!;
const misAJour = "2026-09-10T15:00:00.000Z";
// Kyle, avis n° 14 ; jeudi 10 septembre 2026, midi heure des Antilles.
const jeudiMidi = new Date("2026-09-10T16:00:00.000Z");
const kyle = { id: "al112026", nom: "Kyle" } as SystemeActif;
const prevision = lirePositionsPrevues(points, "AT1")!;
const mf = (niveau: Niveau): AlerteIle => ({ source: "meteo-france", etat: { etat: "ok", niveau, misAJour } });

const rendu = (iles: { ile: typeof guadeloupe; alerte: AlerteIle }[], positions = { al112026: prevision }, langue: "fr" | "en" = "fr") =>
  render(
    <FournisseurLangue langue={langue}>
      <PourVosIles iles={iles} systeme={kyle} positions={positions} maintenant={jeudiMidi} langue={langue} />
    </FournisseurLangue>,
  );

const bloc = () => screen.getByRole("region", { name: "Pour vos îles" });

describe("PourVosIles", () => {
  it("sans île suivie : pas de bloc", () => {
    const { container } = rendu([]);
    expect(container).toBeEmptyDOMElement();
  });

  it("une île suivie : la chronologie en mots du passage de ce système", () => {
    rendu([{ ile: guadeloupe, alerte: mf("orange") }]);
    expect(within(bloc()).getByRole("heading", { level: 3, name: /Kyle passera au plus près .* de Pointe-à-Pitre/ })).toBeVisible();
    expect(within(bloc()).getByRole("list", { name: /Kyle/ })).toBeVisible();
    expect(bloc()).toHaveTextContent("Estimation Siklon · Guadeloupe");
    expect(bloc()).toHaveTextContent(/avis/i);
  });

  it("une île hors du rayon de surveillance : la phrase qui le dit, en estimation Siklon", () => {
    rendu([{ ile: martinique, alerte: mf("vert") }]);
    expect(bloc()).toHaveTextContent(
      `Kyle ne doit pas passer à moins de ${RADIUS_WATCH_KM} km de Fort-de-France d'ici 5 jours (estimation Siklon).`,
    );
  });

  it("sans trajectoire prévue : le dit, sans inventer de passage", () => {
    rendu([{ ile: guadeloupe, alerte: mf("orange") }], {} as { al112026: typeof prevision });
    expect(bloc()).toHaveTextContent("Trajectoire prévue de Kyle indisponible.");
  });

  it("plusieurs îles : une ligne par île, de la plus menacée à la moins menacée, qui ouvre sa page", () => {
    rendu([
      { ile: martinique, alerte: mf("vert") },
      { ile: guadeloupe, alerte: mf("jaune") },
      { ile: saintMartin, alerte: mf("orange") },
    ]);
    const lignes = within(bloc()).getAllByRole("link");
    expect(lignes.map((ligne) => ligne.getAttribute("href"))).toEqual(["/fr/iles/saint-martin", "/fr/iles/guadeloupe", "/fr/iles/martinique"]);
    expect(within(bloc()).getByText("Vigilance orange")).toHaveClass("bg-vig-orange");
    expect(lignes[0]).toHaveTextContent("Saint-Martin · Préparez-vous.");
    expect(lignes[0]).toHaveTextContent(/Kyle passera au plus près .* de Marigot\. Estimation Siklon, avis NHC n° 14\./);
    expect(lignes[0]).toHaveTextContent(/Source : Météo-France, mise à jour du 10 septembre à 11 h 00/);
    expect(lignes[2]).toHaveTextContent(`Kyle ne doit pas passer à moins de ${RADIUS_WATCH_KM} km de Fort-de-France`);
    expect(bloc()).toHaveTextContent("ce n'est pas une équivalence officielle entre Météo-France et le NHC");
    expect(bloc()).toHaveTextContent("La trajectoire peut encore changer de plusieurs dizaines de kilomètres.");
    expect(within(bloc()).queryByRole("heading", { level: 3 })).toBeNull();
  });

  it("existe en anglais", () => {
    rendu([{ ile: martinique, alerte: mf("vert") }, { ile: guadeloupe, alerte: mf("jaune") }], undefined, "en");
    const region = screen.getByRole("region", { name: "For your islands" });
    expect(within(region).getAllByRole("link")[0]).toHaveAttribute("href", "/en/iles/guadeloupe");
    expect(region).toHaveTextContent(`Kyle is not expected to pass within ${RADIUS_WATCH_KM} km of Fort-de-France in the next 5 days (Siklon estimate).`);
  });
});
