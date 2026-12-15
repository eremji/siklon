import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import type { Changement } from "@/lib/fil/changements";
import { ListeChangements } from "./ListeChangements";

// US-29 (#202) : les lignes du fil, chacune avec sa source et son heure, menant à la page de l'île.
const changement = (c: Partial<Changement> & Pick<Changement, "ile" | "source" | "sorte" | "niveau" | "heure">): Changement => ({
  id: `${c.ile} ${c.source} ${c.niveau} ${c.sorte} ${c.heure}`,
  systemeId: "al112026",
  ...c,
});

const orange = changement({ ile: "guadeloupe", source: "meteo-france", sorte: "debut", niveau: "orange", heure: "2026-12-04T10:00:00.000Z" });
const finJaune = changement({ ile: "martinique", source: "meteo-france", sorte: "fin", niveau: "jaune", heure: "2026-12-04T09:00:00.000Z" });
const veille = changement({ ile: "dominique", source: "nhc", sorte: "debut", niveau: "HWA", heure: "2026-12-04T04:00:00.000Z" });
const finAvertissement = changement({ ile: "dominique", source: "nhc", sorte: "fin", niveau: "TWR", heure: "2026-12-04T13:00:00.000Z" });

function rendre(changements: Changement[], langue: "fr" | "en" = "fr", limite?: number) {
  return render(
    <FournisseurLangue langue={langue}>
      <ListeChangements changements={changements} limite={limite} langue={langue} />
    </FournisseurLangue>,
  );
}

describe("ListeChangements", () => {
  it("dit chaque changement en une phrase, avec sa source et son heure des Antilles", () => {
    rendre([finAvertissement, orange, finJaune, veille]);
    const lignes = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(lignes.map((ligne) => ligne.textContent)).toEqual([
      "Dominique : fin de l'avertissement de tempête tropicale (Tropical Storm Warning)NHC · 4 décembre à 09 h 00",
      "Guadeloupe en vigilance orangeMétéo-France · 4 décembre à 06 h 00",
      "Martinique : fin de la vigilance jauneMétéo-France · 4 décembre à 05 h 00",
      "Dominique : veille d'ouragan (Hurricane Watch)NHC · 4 décembre à 00 h 00",
    ]);
  });

  it("une ligne Météo-France mène à la page de l'île, même rattachée à un système", () => {
    rendre([orange]);
    expect(screen.getByRole("link", { name: /Guadeloupe en vigilance orange/ })).toHaveAttribute("href", "/fr/iles/guadeloupe");
  });

  it("une ligne NHC ouvre la fiche de son système ; sans système reconnu, la page de l'île", () => {
    rendre([veille, { ...finAvertissement, systemeId: null }, { ...finJaune, id: "autre", source: "nhc", niveau: "TWA", systemeId: "AL11" }]);
    expect(screen.getByRole("link", { name: /veille d'ouragan/ })).toHaveAttribute("href", "/fr/systemes/al112026");
    expect(screen.getByRole("link", { name: /fin de l'avertissement/ })).toHaveAttribute("href", "/fr/iles/dominique");
    expect(screen.getByRole("link", { name: /Martinique/ })).toHaveAttribute("href", "/fr/iles/martinique");
  });

  it("s'arrête à la limite donnée, en gardant les plus récents", () => {
    rendre([finAvertissement, orange, finJaune], "fr", 2);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.queryByText(/Martinique/)).toBeNull();
  });

  it("en anglais", () => {
    rendre([orange, finJaune, veille, finAvertissement], "en");
    expect(screen.getAllByRole("listitem").map((ligne) => ligne.textContent)).toEqual([
      "Guadeloupe: orange vigilanceMétéo-France · 4 December at 6:00 am",
      "Martinique: yellow vigilance endedMétéo-France · 4 December at 5:00 am",
      "Dominica: Hurricane WatchNHC · 4 December at 12:00 am",
      "Dominica: Tropical Storm Warning endedNHC · 4 December at 9:00 am",
    ]);
    expect(screen.getByRole("link", { name: /Guadeloupe: orange vigilance/ })).toHaveAttribute("href", "/en/iles/guadeloupe");
  });

  it("ignore un niveau ou une île inconnus, plutôt que d'écrire une ligne fausse", () => {
    rendre([changement({ ile: "atlantide", source: "meteo-france", sorte: "debut", niveau: "orange", heure: orange.heure }), changement({ ...orange, niveau: "fuchsia" })]);
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  });
});
