import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Prevision } from "@/lib/nhc/previsions";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import { CarteSimplifiee } from "./CarteSimplifiee";
import { FournisseurIleCarte } from "./ContexteIleCarte";

const kyle: SystemeActif = {
  id: "al112026",
  emplacement: "AT1",
  nom: "Kyle",
  classification: "HU",
  ventKt: 120,
  pressionHpa: 948,
  latitude: 16.8,
  longitude: -58.2,
  avis: { numero: "14", emisLe: "2026-09-10T15:00:00.000Z" },
};

const prevision: Prevision = {
  avis: "14",
  trajectoire: [
    [
      [-58.2, 16.8],
      [-61, 17.5],
      [-64, 18.4],
    ],
  ],
  cone: [],
};

describe("CarteSimplifiee", () => {
  it("se présente comme une image nommée, pour le lecteur d'écran", () => {
    render(<CarteSimplifiee systemes={[kyle]} />);

    expect(screen.getByRole("img", { name: "Carte simplifiée des systèmes actifs" })).toBeInTheDocument();
  });

  it("montre chaque système avec sa pastille et son nom", () => {
    render(<CarteSimplifiee systemes={[kyle]} />);
    const carte = screen.getByRole("img", { name: "Carte simplifiée des systèmes actifs" });

    expect(within(carte).getByText("Kyle")).toBeInTheDocument();
    // Pastille d'un ouragan de catégorie 4.
    expect(within(carte).getByText("4")).toBeInTheDocument();
  });

  it("trace la trajectoire prévue de chaque système", () => {
    const { container } = render(<CarteSimplifiee systemes={[kyle]} previsions={{ al112026: prevision }} />);

    // Un halo puis le trait, comme sur la carte interactive.
    const traces = container.querySelectorAll("polyline");
    expect(traces).toHaveLength(2);
    expect(traces[1].getAttribute("points")?.split(" ")).toHaveLength(3);
  });

  it("situe les îles du référentiel par un point et, quand la place le permet, leur nom", () => {
    const { container } = render(<CarteSimplifiee systemes={[kyle]} />);

    expect(container.querySelectorAll("circle")).toHaveLength(13);
    expect(screen.getByText("Guadeloupe")).toBeInTheDocument();
    expect(screen.getByText("Cuba")).toBeInTheDocument();
  });

  it("place un système et une île à des positions cohérentes (l'est à droite, le nord en haut)", () => {
    const { container } = render(<CarteSimplifiee systemes={[kyle]} />);
    const marqueur = screen.getByText("Kyle").closest<HTMLElement>("[data-systeme]")!;
    const cercles = [...container.querySelectorAll("circle")];
    // Les îles sont dessinées dans l'ordre du référentiel : Guadeloupe d'abord, Trinité en 8e.
    const [guadeloupe, trinite] = [cercles[0], cercles[7]].map((c) => ({
      gauche: (Number(c.getAttribute("cx")) / 400) * 100,
      haut: (Number(c.getAttribute("cy")) / 300) * 100,
    }));

    // Kyle (58,2° O, 16,8° N) est à l'est de la Guadeloupe (61,5° O) et au nord de Trinité (10,7° N).
    expect(Number.parseFloat(marqueur.style.left)).toBeGreaterThan(guadeloupe.gauche);
    expect(Number.parseFloat(marqueur.style.top)).toBeLessThan(trinite.haut);
  });

  it("dessine les terres reçues du serveur sous la trajectoire, les îles et leurs noms (US-23)", () => {
    const terres = "M10 10l5 0 0 5z";
    const { container } = render(
      <CarteSimplifiee systemes={[kyle]} previsions={{ al112026: prevision }} terres={terres} />,
    );
    const svg = container.querySelector("svg")!;
    const terre = svg.querySelector("path[data-terres]")!;

    expect(terre.getAttribute("d")).toBe(terres);
    // Jeton --map-land (DESIGN.md), en clair comme en Veilleuse.
    expect(terre).toHaveClass("fill-land");
    // Premier dessiné, donc dessous.
    expect(svg.firstElementChild).toBe(terre);
  });

  it("sans terres reçues, ne dessine pas de chemin vide", () => {
    const { container } = render(<CarteSimplifiee systemes={[kyle]} />);

    expect(container.querySelector("path[data-terres]")).toBeNull();
  });

  it("en anglais, nomme la carte et les îles en anglais (US-10)", () => {
    render(
      <FournisseurLangue langue="en">
        <CarteSimplifiee systemes={[kyle]} />
      </FournisseurLangue>,
    );

    expect(screen.getByRole("img", { name: "Simplified map of active systems" })).toBeInTheDocument();
    expect(screen.getByText("Jamaica")).toBeInTheDocument();
  });

  describe("centrée sur une île (US-28)", () => {
    const afficher = (depart: string) =>
      render(
        <FournisseurIleCarte slugs={["guadeloupe", "saint-martin"]} depart={depart}>
          <CarteSimplifiee systemes={[kyle]} terres="M1 1l5 0 0 5z" terresParIle={{ "saint-martin": "M2 2l5 0 0 5z" }} />
        </FournisseurIleCarte>,
      ).container;

    it("dessine le cercle de surveillance de l'île choisie en pointillé, entier dans le cadre", () => {
      const cercle = afficher("saint-martin").querySelector("polygon[data-cercle]")!;

      expect(cercle).toHaveAttribute("stroke-dasharray");
      const points = cercle.getAttribute("points")!.split(" ").map((p) => p.split(",").map(Number));
      expect(points.length).toBeGreaterThan(32);
      for (const [x, y] of points) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(400);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(300);
      }
    });

    it("met l'île choisie en surbrillance, nommée, et donne un simple repère aux autres îles suivies", () => {
      const carte = afficher("saint-martin");

      expect(carte.querySelectorAll('[data-repere="choisie"]')).toHaveLength(1);
      expect(carte.querySelectorAll('[data-repere="suivie"]')).toHaveLength(1);
      expect(screen.getByText("Saint-Martin")).toBeInTheDocument();
    });

    it("dessine les côtes calculées pour le cadre de l'île choisie", () => {
      expect(afficher("saint-martin").querySelector("path[data-terres]")).toHaveAttribute("d", "M2 2l5 0 0 5z");
    });

    it("ne dessine pas les côtes d'un autre cadre quand celles de l'île manquent", () => {
      expect(afficher("guadeloupe").querySelector("path[data-terres]")).toBeNull();
    });

    it("ne dessine ni cercle ni repère sans île", () => {
      const { container } = render(<CarteSimplifiee systemes={[kyle]} />);

      expect(container.querySelector("[data-cercle], [data-repere]")).toBeNull();
    });
  });
});
