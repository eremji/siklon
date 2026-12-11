import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EtatFlux } from "@/lib/nhc/client";
import type { SystemeActif } from "@/lib/nhc/systemes";
import userEvent from "@testing-library/user-event";
import { FournisseurIleCarte } from "@/components/carte/ContexteIleCarte";
import { SelecteurIle } from "@/components/carte/SelecteurIle";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import { ListeSystemes } from "./ListeSystemes";

const luLe = "2026-09-10T16:00:00.000Z";

function systeme(partiel: Partial<SystemeActif>): SystemeActif {
  return {
    id: "al112026",
    emplacement: "AT1",
    nom: "Kyle",
    classification: "HU",
    ventKt: 120,
    pressionHpa: 948,
    latitude: 16.8,
    longitude: -58.2,
    avis: { numero: "14", emisLe: "2026-09-10T15:00:00.000Z" },
    ...partiel,
  };
}

function ok(systemes: SystemeActif[], rejetes = 0): EtatFlux {
  return { etat: "ok", systemes, rejetes, luLe };
}

describe("ListeSystemes", () => {
  it("affiche le nom, le type et la catégorie de chaque système", () => {
    render(
      <ListeSystemes langue="fr"
        flux={ok([
          systeme({}),
          systeme({ id: "al122026", nom: "Leah", classification: "TS", ventKt: 45 }),
        ])}
      />,
    );

    const elements = within(screen.getByRole("list", { name: "Systèmes actifs" })).getAllByRole("listitem");
    expect(elements).toHaveLength(2);
    expect(elements[0]).toHaveTextContent("Kyle");
    expect(elements[0]).toHaveTextContent("Ouragan de catégorie 4");
    expect(elements[1]).toHaveTextContent("Leah");
    expect(elements[1]).toHaveTextContent("Tempête tropicale");
    expect(elements[1]).not.toHaveTextContent("catégorie");
  });

  it("mène à la fiche de chaque système depuis son nom (US-02)", () => {
    render(<ListeSystemes langue="fr" flux={ok([systeme({}), systeme({ id: "al122026", nom: "Leah" })])} />);

    expect(screen.getByRole("link", { name: "Leah" })).toHaveAttribute("href", "/fr/systemes/al122026");
  });

  it("indique clairement qu'aucun système n'est actif", () => {
    render(<ListeSystemes langue="fr" flux={ok([])} />);

    expect(screen.getByText("Aucun système actif dans l'Atlantique.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("distingue un flux indisponible de l'absence de système", () => {
    render(<ListeSystemes langue="fr" flux={{ etat: "indisponible", luLe }} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Les données du NHC sont momentanément indisponibles.");
    expect(screen.queryByText(/Aucun système actif/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /nhc\.noaa\.gov/ })).toHaveAttribute("href", "https://www.nhc.noaa.gov/");
  });

  it("signale les systèmes écartés et renvoie vers la source officielle", () => {
    render(<ListeSystemes langue="fr" flux={ok([systeme({})], 2)} />);

    expect(screen.getByRole("alert")).toHaveTextContent("2 systèmes n'ont pas pu être affichés.");
    expect(screen.getByRole("link", { name: /nhc\.noaa\.gov/ })).toBeInTheDocument();
  });

  it("affiche le numéro et l'heure de l'avis de chaque système", () => {
    render(<ListeSystemes langue="fr" flux={ok([systeme({})])} />);

    expect(screen.getByRole("listitem")).toHaveTextContent("Avis n° 14 du 10 septembre à 11 h 00");
  });

  it("indique pour chaque système si la trajectoire et le cône sont disponibles", () => {
    render(
      <ListeSystemes langue="fr"
        flux={ok([systeme({}), systeme({ id: "al122026", nom: "Leah", classification: "TS", ventKt: 45 })])}
        previsions={{ al112026: { avis: "14", trajectoire: [], cone: [] } }}
      />,
    );

    const [kyle, leah] = screen.getAllByRole("listitem");
    expect(kyle).toHaveTextContent("Trajectoire et cône prévus : avis n° 14");
    expect(leah).toHaveTextContent("Trajectoire et cône non disponibles pour le moment");
  });

  it("cite la source et l'heure du dernier avis NHC", () => {
    render(
      <ListeSystemes langue="fr"
        flux={ok([
          systeme({ avis: { numero: "13", emisLe: "2026-09-10T09:00:00.000Z" } }),
          systeme({ id: "al122026", nom: "Leah", avis: { numero: "3", emisLe: "2026-09-10T15:00:00.000Z" } }),
        ])}
      />,
    );

    expect(
      screen.getByText("Source : NHC, dernier avis le 10 septembre à 11 h 00 (heure des Antilles françaises)."),
    ).toBeInTheDocument();
  });

  it("cite la source et l'heure de lecture du flux quand aucun système n'est actif", () => {
    render(<ListeSystemes langue="fr" flux={ok([])} />);

    expect(
      screen.getByText("Source : NHC, flux lu le 10 septembre à 12 h 00 (heure des Antilles françaises)."),
    ).toBeInTheDocument();
  });

  describe("obsolescence", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("signale le système dont l'avis a plus de 6 h, et lui seul", () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2026-09-10T19:00:00.000Z"));
      render(
        <ListeSystemes langue="fr"
          flux={ok([
            systeme({ avis: { numero: "13", emisLe: "2026-09-10T09:00:00.000Z" } }),
            systeme({ id: "al122026", nom: "Leah", avis: { numero: "3", emisLe: "2026-09-10T15:00:00.000Z" } }),
          ])}
        />,
      );

      const [kyle, leah] = screen.getAllByRole("listitem");
      expect(kyle).toHaveTextContent("Données possiblement obsolètes");
      expect(leah).not.toHaveTextContent("Données possiblement obsolètes");
    });
  });

  it("signale un système écarté même quand aucun autre n'est affiché", () => {
    render(<ListeSystemes langue="fr" flux={ok([], 1)} />);

    expect(screen.getByRole("alert")).toHaveTextContent("1 système n'a pas pu être affiché.");
    expect(screen.queryByText(/Aucun système actif/)).not.toBeInTheDocument();
  });
});

describe("ListeSystemes en anglais (US-10)", () => {
  it("décrit chaque système, son avis et sa prévision en anglais", () => {
    render(
      <ListeSystemes
        langue="en"
        flux={ok([systeme({}), systeme({ id: "al122026", nom: "Leah", classification: "TS", ventKt: 45 })])}
        previsions={{ al112026: { avis: "14", cone: [], trajectoire: [] } }}
      />,
    );
    const elements = within(screen.getByRole("list", { name: "Active systems" })).getAllByRole("listitem");
    expect(elements[0]).toHaveTextContent("Category 4 hurricane");
    expect(elements[0]).toHaveTextContent("Advisory 14 issued 10 September at 11:00 am");
    expect(elements[0]).toHaveTextContent("Forecast track and cone: advisory 14");
    expect(elements[1]).toHaveTextContent("Tropical storm");
    expect(elements[1]).toHaveTextContent("Forecast track and cone not available yet");
  });

  it("donne la source et l'heure du dernier avis, à l'heure des Antilles", () => {
    render(<ListeSystemes langue="en" flux={ok([systeme({})])} />);
    expect(
      screen.getByText("Source: NHC, latest advisory 10 September at 11:00 am (Atlantic Standard Time, UTC−4)."),
    ).toBeInTheDocument();
  });

  it("sans système, le dit et donne l'heure de lecture du flux", () => {
    render(<ListeSystemes langue="en" flux={ok([])} />);
    expect(screen.getByText("No active systems in the Atlantic.")).toBeInTheDocument();
    expect(
      screen.getByText("Source: NHC, data read 10 September at 12:00 pm (Atlantic Standard Time, UTC−4)."),
    ).toBeInTheDocument();
  });

  it("signale les systèmes écartés et un flux indisponible", () => {
    const { unmount } = render(<ListeSystemes langue="en" flux={ok([systeme({})], 3)} />);
    expect(screen.getByRole("alert")).toHaveTextContent("3 systems could not be displayed. See nhc.noaa.gov.");
    unmount();
    render(<ListeSystemes langue="en" flux={ok([systeme({})], 1)} />);
    expect(screen.getByRole("alert")).toHaveTextContent("1 system could not be displayed.");
  });

  it("signale un flux indisponible", () => {
    render(<ListeSystemes langue="en" flux={{ etat: "indisponible", luLe }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("NHC data is temporarily unavailable. See nhc.noaa.gov.");
  });
});

describe("ListeSystemes quand le NHC ne répond plus (US-11)", () => {
  it("montre la dernière donnée connue et avertit que la mise à jour a échoué (US-11)", () => {
    const echecLe = "2026-09-10T17:00:00.000Z";
    render(<ListeSystemes langue="fr" flux={{ etat: "ok", systemes: [systeme({})], rejetes: 0, luLe, echecLe }} />);

    expect(screen.getByRole("alert")).toHaveTextContent("La mise à jour des données du NHC a échoué.");
    expect(screen.getByRole("link", { name: "Kyle" })).toBeInTheDocument();
  });

  describe("distances à l'île choisie (US-28)", () => {
    const flux = ok([systeme({}), systeme({ id: "al122026", nom: "Leah", latitude: 12.4, longitude: -41 })]);
    const lignes = () => within(screen.getByRole("list", { name: "Systèmes actifs" })).getAllByRole("listitem");
    afterEach(() => window.history.replaceState(null, "", "/"));

    it("donne la distance de chaque système à la ville de l'île, arrondie à 10 km, comme une estimation Siklon", () => {
      render(
        <FournisseurIleCarte slugs={["saint-martin"]} depart="saint-martin">
          <ListeSystemes langue="fr" flux={flux} />
        </FournisseurIleCarte>,
      );

      expect(screen.getByText("Distance à Marigot · estimation Siklon")).toBeInTheDocument();
      // Orthodromie depuis Marigot : 540 km vers Kyle, 2 450 km vers Leah.
      expect(lignes()[0]).toHaveTextContent("540 km de Marigot");
      expect(lignes()[1]).toHaveTextContent(/2\s450 km de Marigot/);
    });

    it("recalcule les distances quand on choisit une autre île", async () => {
      render(
        <FournisseurIleCarte slugs={["saint-martin", "guadeloupe"]} depart="saint-martin">
          <SelecteurIle />
          <ListeSystemes langue="fr" flux={flux} />
        </FournisseurIleCarte>,
      );

      await userEvent.click(screen.getByRole("button", { name: "Guadeloupe" }));

      expect(screen.getByText("Distance à Pointe-à-Pitre · estimation Siklon")).toBeInTheDocument();
      expect(lignes()[0]).toHaveTextContent("360 km de Pointe-à-Pitre");
    });

    it("n'affiche aucune distance sans île", () => {
      render(<ListeSystemes langue="fr" flux={flux} />);

      expect(screen.queryByText(/Distance à/)).not.toBeInTheDocument();
      expect(lignes()[0]).not.toHaveTextContent(/km de/);
    });

    it("n'annonce pas de distance sans système actif", () => {
      render(
        <FournisseurIleCarte slugs={["saint-martin"]} depart="saint-martin">
          <ListeSystemes langue="fr" flux={ok([])} />
        </FournisseurIleCarte>,
      );

      expect(screen.queryByText(/Distance à/)).not.toBeInTheDocument();
    });

    it("en anglais, écrit les distances en anglais (US-10)", () => {
      render(
        <FournisseurLangue langue="en">
          <FournisseurIleCarte slugs={["saint-martin"]} depart="saint-martin">
            <ListeSystemes langue="en" flux={flux} />
          </FournisseurIleCarte>
        </FournisseurLangue>,
      );

      expect(screen.getByText("Distance to Marigot · Siklon estimate")).toBeInTheDocument();
      expect(screen.getAllByRole("listitem")[1]).toHaveTextContent("2,450 km from Marigot");
    });
  });
});
