import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import type { BilanCatnat as Bilan } from "@/lib/db/catnat";
import { trouverIle } from "@/lib/iles";
import { BilanCatnat } from "./BilanCatnat";

afterEach(cleanup);

const guadeloupe = trouverIle("guadeloupe")!;
const DEPUIS = "2006-12-15";
const bilan = (nombre: number, dernier: string | null): Bilan => ({
  fichier: "catnat_gaspar_2026-11-02.csv",
  millesime: "2026-11-02",
  iles: ["guadeloupe", "martinique"],
  premierEvenement: "1990-10-03",
  importeLe: new Date("2026-12-15T10:00:00Z"),
  nombre,
  dernier,
});
const region = () => screen.getByRole("region", { name: "Catastrophe naturelle" });

describe("BilanCatnat", () => {
  it("est une section de la page, sans carte encadrée (refonte G, #206)", () => {
    render(<BilanCatnat langue="fr" ile={guadeloupe} depuis={DEPUIS} bilan={bilan(9, "2017-11-29")} />);
    expect(region()).not.toHaveClass("bg-surface");
  });

  it("donne le nombre d'arrêtés liés aux cyclones sur 20 ans, la date du dernier et la source datée", () => {
    render(<BilanCatnat langue="fr" ile={guadeloupe} depuis={DEPUIS} bilan={bilan(9, "2017-11-29")} />);
    expect(region()).toHaveTextContent(
      "Depuis le 15 décembre 2006 (20 ans), 9 arrêtés de catastrophe naturelle liés à un cyclone ont été publiés au Journal officiel pour les communes de l'île. Le dernier date du 29 novembre 2017.",
    );
    expect(region()).toHaveTextContent(
      `Un arrêté est lié à un cyclone quand l'événement reconnu recoupe les jours où son centre est passé à moins de ${RADIUS_WATCH_KM} km de Pointe-à-Pitre. La fiche de chaque cyclone donne les communes.`,
    );
    expect(screen.getByText(/^Source : base GASPAR.+Fichier du 2 novembre 2026\.$/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Base GASPAR sur data.gouv.fr" })).toBeInTheDocument();
  });

  it("accorde la phrase au singulier", () => {
    render(<BilanCatnat langue="fr" ile={guadeloupe} depuis={DEPUIS} bilan={bilan(1, "2017-11-29")} />);
    expect(region()).toHaveTextContent(
      "Depuis le 15 décembre 2006 (20 ans), 1 arrêté de catastrophe naturelle lié à un cyclone a été publié au Journal officiel pour les communes de l'île, le 29 novembre 2017.",
    );
  });

  it("dit qu'aucun arrêté n'a été publié sur la période", () => {
    render(<BilanCatnat langue="fr" ile={guadeloupe} depuis={DEPUIS} bilan={bilan(0, null)} />);
    expect(region()).toHaveTextContent(
      "Depuis le 15 décembre 2006 (20 ans), aucun arrêté de catastrophe naturelle lié à un cyclone n'a été publié au Journal officiel pour les communes de l'île.",
    );
    expect(screen.getByText(/Fichier du 2 novembre 2026/)).toBeInTheDocument();
  });

  it("dit que la base ne couvre pas Saint-Martin, avec la source", () => {
    render(<BilanCatnat langue="fr" ile={trouverIle("saint-martin")!} depuis={DEPUIS} bilan={bilan(0, null)} />);
    expect(region()).toHaveTextContent("La base GASPAR ne recense pas les arrêtés de Saint-Martin.");
    expect(region()).not.toHaveTextContent("Depuis le");
    expect(screen.getByText(/Fichier du 2 novembre 2026/)).toBeInTheDocument();
  });

  it("le dit tant qu'aucun import n'a eu lieu, ou si la base est indisponible", () => {
    const { rerender } = render(<BilanCatnat langue="fr" ile={guadeloupe} depuis={DEPUIS} bilan={null} />);
    expect(region()).toHaveTextContent("Les arrêtés de catastrophe naturelle ne sont pas encore disponibles.");
    rerender(<BilanCatnat langue="fr" ile={guadeloupe} depuis={DEPUIS} bilan="indisponible" />);
    expect(region()).toHaveTextContent("Les arrêtés sont momentanément indisponibles. Réessayez plus tard.");
    expect(screen.queryByText(/Source/)).toBeNull();
  });

  it("n'affiche rien pour une île non française", () => {
    const { container } = render(
      <BilanCatnat langue="fr" ile={trouverIle("dominique")!} depuis={DEPUIS} bilan={bilan(9, "2017-11-29")} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("parle anglais", () => {
    render(<BilanCatnat langue="en" ile={guadeloupe} depuis={DEPUIS} bilan={bilan(9, "2017-11-29")} />);
    expect(screen.getByRole("region", { name: "Natural disaster" })).toHaveTextContent(
      "Since 15 December 2006 (20 years), 9 natural disaster orders linked to a storm have been published in the Journal officiel for the island's municipalities. The latest dates from 29 November 2017.",
    );
  });
});
