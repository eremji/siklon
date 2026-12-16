import { act, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { emprise } from "@/lib/carte/emprise";
import { cadrageIle, cercleSurveillance } from "@/lib/carte/surveillance";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { trouverIle } from "@/lib/iles";
import type { styleCarte } from "@/lib/carte/style";
import type { Prevision } from "@/lib/nhc/previsions";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { CarteSystemes } from "./CarteSystemes";
import { FournisseurIleCarte } from "./ContexteIleCarte";
import { SelecteurIle } from "./SelecteurIle";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";

// jsdom n'a pas WebGL : MapLibre est remplacé par un double qui enregistre les appels.
const espion = vi.hoisted(() => ({
  options: [] as Record<string, unknown>[],
  marqueurs: [] as { lngLat: [number, number]; element: HTMLElement }[],
  retraits: 0,
  echoue: false,
  workerUrl: "",
  surChargement: [] as (() => void)[],
  surDonnees: [] as ((e: Record<string, unknown>) => void)[],
  peintures: [] as [string, string, unknown][],
  donnees: [] as [string, { features: { geometry: { coordinates: unknown } }[] }][],
  cadrages: [] as unknown[],
}));

vi.mock("maplibre-gl", () => {
  class Map {
    constructor(options: Record<string, unknown> & { container: HTMLElement }) {
      if (espion.echoue) throw new Error("WebGL indisponible");
      espion.options.push(options);
      this.container = options.container;
    }
    container: HTMLElement;
    remove() {
      espion.retraits += 1;
    }
    setPaintProperty(couche: string, propriete: string, valeur: unknown) {
      espion.peintures.push([couche, propriete, valeur]);
    }
    getSource(id: string) {
      return { setData: (donnees: (typeof espion.donnees)[number][1]) => espion.donnees.push([id, donnees]) };
    }
    fitBounds(bounds: unknown) {
      espion.cadrages.push(bounds);
    }
    on(evenement: string, rappel: (e: Record<string, unknown>) => void) {
      if (evenement === "sourcedata") espion.surDonnees.push(rappel);
      return this;
    }
    once(evenement: string, rappel: () => void) {
      if (evenement === "load") espion.surChargement.push(rappel);
      return this;
    }
  }
  class Marker {
    element: HTMLElement;
    lngLat: [number, number] = [0, 0];
    constructor({ element }: { element: HTMLElement }) {
      this.element = element;
    }
    setLngLat(lngLat: [number, number]) {
      this.lngLat = lngLat;
      return this;
    }
    addTo(carte: Map) {
      carte.container.appendChild(this.element);
      espion.marqueurs.push(this);
      return this;
    }
    remove() {
      this.element.remove();
      espion.marqueurs = espion.marqueurs.filter((marqueur) => marqueur !== this);
      return this;
    }
  }
  function setWorkerUrl(url: string) {
    espion.workerUrl = url;
  }
  return { Map, Marker, setWorkerUrl };
});

const systemes: SystemeActif[] = [
  {
    id: "al112026",
    emplacement: "AT1",
    nom: "Kyle",
    classification: "HU",
    ventKt: 120,
    pressionHpa: 948,
    latitude: 16.8,
    longitude: -58.2,
    avis: { numero: "14", emisLe: "2026-09-10T15:00:00.000Z" },
  },
  {
    id: "al122026",
    emplacement: "AT2",
    nom: "Leah",
    classification: "TS",
    ventKt: 45,
    pressionHpa: 1002,
    latitude: 12.4,
    longitude: -41.0,
    avis: { numero: "3", emisLe: "2026-09-10T15:00:00.000Z" },
  },
];

describe("CarteSystemes", () => {
  afterEach(() => {
    espion.options = [];
    espion.marqueurs = [];
    espion.retraits = 0;
    espion.echoue = false;
    espion.workerUrl = "";
    espion.surChargement = [];
    espion.surDonnees = [];
    espion.peintures = [];
    espion.donnees = [];
    espion.cadrages = [];
    window.history.replaceState(null, "", "/");
    document.documentElement.style.removeProperty("--map-land");
    document.documentElement.style.removeProperty("--map-sea");
  });

  it("peint la terre en fond dès qu'une tuile du fond de carte est chargée, et pas avant", async () => {
    document.documentElement.style.setProperty("--map-land", "#3F6B4F");
    render(<CarteSystemes systemes={systemes} />);
    await waitFor(() => expect(espion.surDonnees).toHaveLength(1));

    // Ni un changement de la source sans tuile, ni la source des prévisions ne prouvent que les tuiles arrivent.
    espion.surDonnees[0]({ sourceId: "openmaptiles" });
    espion.surDonnees[0]({ sourceId: "previsions", tile: {} });
    expect(espion.peintures).toEqual([]);

    espion.surDonnees[0]({ sourceId: "openmaptiles", tile: {} });
    expect(espion.peintures).toContainEqual(["fond", "background-color", "#3F6B4F"]);
  });

  it("se repeint quand l'utilisateur choisit un autre thème (#196)", async () => {
    render(<CarteSystemes systemes={systemes} />);
    await waitFor(() => expect(espion.surChargement).toHaveLength(1));
    act(() => espion.surChargement[0]());
    espion.peintures = [];

    document.documentElement.style.setProperty("--map-sea", "#0D1113");
    act(() => {
      window.dispatchEvent(new Event("siklon:theme"));
    });

    expect(espion.peintures).toContainEqual(["mer", "fill-color", "#0D1113"]);
  });

  it("ouvre la carte sur une emprise qui montre tous les systèmes", async () => {
    render(<CarteSystemes systemes={systemes} />);

    await waitFor(() => expect(espion.options).toHaveLength(1));
    expect(espion.options[0]).toMatchObject({ bounds: emprise(systemes) });
  });

  it("place chaque système à sa position, avec son nom", async () => {
    render(<CarteSystemes systemes={systemes} />);

    const carte = screen.getByRole("region", { name: "Carte des systèmes actifs" });
    expect(await within(carte).findByText("Kyle")).toBeInTheDocument();
    expect(within(carte).getByText("Leah")).toBeInTheDocument();
    expect(espion.marqueurs.map((m) => m.lngLat)).toEqual([
      [-58.2, 16.8],
      [-41.0, 12.4],
    ]);
  });

  it("trace la trajectoire et le cône, et élargit la vue pour les montrer", async () => {
    const prevision: Prevision = {
      avis: "14",
      trajectoire: [
        [
          [-58.2, 16.8],
          [-75.0, 24.1],
        ],
      ],
      cone: [],
    };
    render(<CarteSystemes systemes={systemes} previsions={{ al112026: prevision }} />);

    await waitFor(() => expect(espion.options).toHaveLength(1));
    const { style, bounds } = espion.options[0] as { style: ReturnType<typeof styleCarte>; bounds: unknown };
    expect(style.sources.previsions.data.features).toHaveLength(1);
    expect(bounds).toEqual(
      emprise([
        ...systemes,
        { longitude: -58.2, latitude: 16.8 },
        { longitude: -75.0, latitude: 24.1 },
      ]),
    );
  });

  it("décrit chaque marqueur en français, sans le présenter comme un bouton", async () => {
    render(<CarteSystemes systemes={systemes} />);

    await waitFor(() => expect(espion.marqueurs).toHaveLength(2));
    expect(espion.marqueurs[0].element).toHaveAttribute("role", "group");
    expect(espion.marqueurs[0].element).toHaveAttribute("aria-label", "Kyle, Ouragan de catégorie 4");
    expect(espion.options[0]).toMatchObject({ locale: { "Map.Title": "Carte interactive des systèmes actifs" } });
  });

  it("libère la carte quand le composant disparaît", async () => {
    const { unmount } = render(<CarteSystemes systemes={systemes} />);
    await waitFor(() => expect(espion.options).toHaveLength(1));
    const avant = espion.retraits;

    unmount();

    expect(espion.retraits).toBe(avant + 1);
  });

  it("indique à MapLibre l'adresse de son worker avant de créer la carte", async () => {
    render(<CarteSystemes systemes={systemes} />);

    await waitFor(() => expect(espion.options).toHaveLength(1));
    expect(espion.workerUrl).toMatch(/maplibre-gl-worker\.mjs$/);
  });

  it("signale la carte comme occupée jusqu'à ce que MapLibre l'ait chargée", async () => {
    render(<CarteSystemes systemes={systemes} />);

    await waitFor(() => expect(espion.surChargement).toHaveLength(1));
    const conteneur = espion.options[0].container as HTMLElement;
    expect(conteneur).toHaveAttribute("aria-busy", "true");

    act(() => espion.surChargement[0]());

    expect(conteneur).toHaveAttribute("aria-busy", "false");
  });

  it("affiche la carte simplifiée quand la carte interactive ne peut pas s'afficher (US-14)", async () => {
    espion.echoue = true;
    render(<CarteSystemes systemes={systemes} />);

    expect(await screen.findByRole("status")).toHaveTextContent(
      "La carte interactive n'a pas pu s'afficher : voici une carte simplifiée. La liste des systèmes reste à jour ci-dessous.",
    );
    const simplifiee = screen.getByRole("img", { name: "Carte simplifiée des systèmes actifs" });
    expect(within(simplifiee).getByText("Kyle")).toBeInTheDocument();
  });

  it("transmet à la carte simplifiée les terres calculées sur le serveur (US-23)", async () => {
    espion.echoue = true;
    render(<CarteSystemes systemes={systemes} terres="M10 10l5 0 0 5z" />);

    const simplifiee = await screen.findByRole("img", { name: "Carte simplifiée des systèmes actifs" });
    expect(simplifiee.querySelector("path[data-terres]")).toHaveAttribute("d", "M10 10l5 0 0 5z");
  });

  // Délais réels : assez longs pour qu'un runner de CI chargé crée la carte avant la fin du délai (#221).
  it("remplace par la carte simplifiée une carte interactive encore en chargement après le délai (US-14)", async () => {
    render(<CarteSystemes systemes={systemes} delaiMs={300} />);
    await waitFor(() => expect(espion.options).toHaveLength(1));

    expect(
      await screen.findByRole("img", { name: "Carte simplifiée des systèmes actifs" }, { timeout: 3000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("voici une carte simplifiée");
    // La carte interactive est libérée : elle ne remplacera pas le dessin plus tard.
    await waitFor(() => expect(espion.retraits).toBe(1));
    expect(screen.getByRole("region", { name: "Carte des systèmes actifs" }).querySelector("[aria-busy]")).toBeNull();
  });

  it("garde la carte interactive chargée avant le délai", async () => {
    render(<CarteSystemes systemes={systemes} delaiMs={500} />);
    await waitFor(() => expect(espion.surChargement).toHaveLength(1));
    act(() => espion.surChargement[0]());

    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(screen.queryByRole("img", { name: "Carte simplifiée des systèmes actifs" })).toBeNull();
    expect(espion.retraits).toBe(0);
  });

  it("affiche d'emblée la carte simplifiée, sans télécharger MapLibre, sur une connexion économe (US-14)", async () => {
    Object.defineProperty(navigator, "connection", { value: { saveData: true }, configurable: true });
    try {
      render(<CarteSystemes systemes={systemes} />);

      expect(screen.getByRole("img", { name: "Carte simplifiée des systèmes actifs" })).toBeInTheDocument();
      expect(screen.getByRole("status")).toHaveTextContent(
        "Connexion lente ou économiseur de données : voici une carte simplifiée, plus légère.",
      );
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(espion.options).toHaveLength(0);
    } finally {
      Reflect.deleteProperty(navigator, "connection");
    }
  });

  it("en anglais, décrit la carte, ses commandes et ses marqueurs en anglais (US-10)", async () => {
    render(
      <FournisseurLangue langue="en">
        <CarteSystemes systemes={systemes} />
      </FournisseurLangue>,
    );

    expect(screen.getByRole("region", { name: "Map of active systems" })).toBeInTheDocument();
    await waitFor(() => expect(espion.marqueurs).toHaveLength(2));
    expect(espion.marqueurs[0].element).toHaveAttribute("aria-label", "Kyle, Category 4 hurricane");
    expect(espion.options[0]).toMatchObject({
      locale: {
        "Map.Title": "Interactive map of active systems",
        "AttributionControl.ToggleAttribution": "Show or hide map credits",
        "AttributionControl.MapFeedback": "Report an error on the map",
      },
    });
  });

  it("en anglais, affiche la carte simplifiée si la carte interactive ne peut pas s'afficher", async () => {
    espion.echoue = true;
    render(
      <FournisseurLangue langue="en">
        <CarteSystemes systemes={systemes} />
      </FournisseurLangue>,
    );

    expect(await screen.findByRole("status")).toHaveTextContent(
      "The interactive map could not be displayed, so here is a simplified map. The list of systems below is still up to date.",
    );
    expect(screen.getByRole("img", { name: "Simplified map of active systems" })).toBeInTheDocument();
  });

  describe("sur la fiche d'un système (#206)", () => {
    it("est plus basse et nommée d'après le système", async () => {
      render(<CarteSystemes systemes={systemes.slice(0, 1)} surFiche />);

      await waitFor(() => expect(espion.options).toHaveLength(1));
      expect(screen.getByRole("region", { name: "Carte de Kyle" })).toBeInTheDocument();
      expect(espion.options[0].container as HTMLElement).toHaveClass("h-48");
    });

    it("ne renvoie pas à une liste absente quand elle passe en carte simplifiée", async () => {
      espion.echoue = true;
      render(<CarteSystemes systemes={systemes.slice(0, 1)} surFiche />);

      expect(await screen.findByRole("status")).toHaveTextContent(
        /^La carte interactive n'a pas pu s'afficher : voici une carte simplifiée\.$/,
      );
    });

    it("en anglais", async () => {
      espion.echoue = true;
      render(
        <FournisseurLangue langue="en">
          <CarteSystemes systemes={systemes.slice(0, 1)} surFiche />
        </FournisseurLangue>,
      );

      expect(await screen.findByRole("status")).toHaveTextContent(/^The interactive map could not be displayed, so here is a simplified map\.$/);
      expect(screen.getByRole("region", { name: "Map of Kyle" })).toBeInTheDocument();
    });
  });

  describe("centrée sur une île (US-28)", () => {
    const saintMartin = trouverIle("saint-martin")!;
    const guadeloupe = trouverIle("guadeloupe")!;
    const slugs = ["guadeloupe", "saint-martin"];
    const marqueur = (nom: RegExp) =>
      espion.marqueurs.find(({ element }) => nom.test(element.getAttribute("aria-label") ?? ""));

    function afficher() {
      return render(
        <FournisseurIleCarte slugs={slugs} depart="saint-martin">
          <SelecteurIle />
          <CarteSystemes systemes={systemes} />
        </FournisseurIleCarte>,
      );
    }

    it("s'ouvre sur le cercle de l'île de départ", async () => {
      afficher();

      await waitFor(() => expect(espion.options).toHaveLength(1));
      const { style, bounds } = espion.options[0] as { style: ReturnType<typeof styleCarte>; bounds: unknown };
      expect(bounds).toEqual(cadrageIle(saintMartin, systemes, {}));
      expect(style.sources.surveillance.data.features[0]?.geometry.coordinates).toEqual(
        cercleSurveillance(saintMartin.pointReference, RADIUS_WATCH_KM),
      );
    });

    it("nomme l'île choisie et donne un simple repère aux autres îles suivies", async () => {
      afficher();

      await waitFor(() => expect(espion.marqueurs).toHaveLength(4));
      const choisie = marqueur(/^Saint-Martin, cercle de 300 km autour de Marigot$/)!;
      expect(choisie.lngLat).toEqual([-63.08, 18.07]);
      expect(choisie.element).toHaveTextContent("Saint-Martin");
      const autre = marqueur(/^Guadeloupe$/)!;
      expect(autre.lngLat).toEqual([-61.53, 16.24]);
      expect(autre.element).toBeEmptyDOMElement();
    });

    it("déplace le cercle et recadre la carte sur l'île touchée, sans recréer la carte", async () => {
      afficher();
      await waitFor(() => expect(espion.surChargement).toHaveLength(1));
      act(() => espion.surChargement[0]());
      // La carte s'ouvre déjà sur l'île de départ : rien à recadrer.
      expect(espion.cadrages).toEqual([]);
      const retraits = espion.retraits;

      await userEvent.click(screen.getByRole("button", { name: "Guadeloupe" }));

      expect(espion.cadrages).toEqual([cadrageIle(guadeloupe, systemes, {})]);
      const [source, donnees] = espion.donnees.at(-1)!;
      expect(source).toBe("surveillance");
      expect(donnees.features[0].geometry.coordinates).toEqual(
        cercleSurveillance(guadeloupe.pointReference, RADIUS_WATCH_KM),
      );
      expect(marqueur(/^Guadeloupe, cercle/)?.element).toHaveTextContent("Guadeloupe");
      expect(marqueur(/^Saint-Martin$/)).toBeDefined();
      expect(espion.marqueurs).toHaveLength(4);
      expect(espion.options).toHaveLength(1);
      expect(espion.retraits).toBe(retraits);
    });

    it("recadre à la fin du chargement si l'île a changé entre-temps", async () => {
      afficher();
      await waitFor(() => expect(espion.surChargement).toHaveLength(1));
      await userEvent.click(screen.getByRole("button", { name: "Guadeloupe" }));
      expect(espion.cadrages).toEqual([]);

      act(() => espion.surChargement[0]());

      expect(espion.cadrages).toEqual([cadrageIle(guadeloupe, systemes, {})]);
    });
  });
});
