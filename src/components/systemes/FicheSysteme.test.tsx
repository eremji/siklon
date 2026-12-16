import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { FicheSysteme } from "./FicheSysteme";

function systeme(partiel: Partial<SystemeActif> = {}): SystemeActif {
  return {
    id: "al112026",
    emplacement: "AT1",
    nom: "Kyle",
    classification: "HU",
    ventKt: 120,
    pressionHpa: 948,
    latitude: 16.8,
    longitude: -58.2,
    avis: {
      numero: "14",
      emisLe: "2026-09-10T15:00:00.000Z",
      url: "https://www.nhc.noaa.gov/text/MIATCPAT1.shtml",
    },
    deplacement: { directionDeg: 285, vitesseMph: 12 },
    ...partiel,
  };
}

// Valeur (dd) qui suit un libellé (dt) dans une zone donnée.
function valeur(zone: HTMLElement, libelle: string): string {
  return within(zone).getByText(libelle, { selector: "dt" }).nextElementSibling?.textContent ?? "";
}

const mesures = () => screen.getByRole("region", { name: "Intensité et déplacement" });
const origine = () => screen.getByText("Valeurs d'origine du NHC").closest("details") as HTMLElement;

describe("FicheSysteme", () => {
  it("présente le système par son nom, son type et sa catégorie", () => {
    render(<FicheSysteme langue="fr" systeme={systeme()} />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Kyle");
    expect(screen.getByText("Ouragan de catégorie 4")).toBeInTheDocument();
  });

  it("affiche vents, pression, déplacement et position en unités métriques", () => {
    render(<FicheSysteme langue="fr" systeme={systeme()} />);

    expect(valeur(mesures(), "Vents maximaux soutenus")).toBe("220 km/h");
    expect(valeur(mesures(), "Pression centrale")).toBe("948 hPa");
    expect(valeur(mesures(), "Déplacement")).toBe("Vers l'ouest-nord-ouest à 19 km/h");
    expect(valeur(mesures(), "Position")).toBe("16,8° N, 58,2° O");
  });

  it("garde consultables les valeurs d'origine du NHC (nœuds, mph, mb, degrés)", () => {
    render(<FicheSysteme langue="fr" systeme={systeme()} />);

    expect(valeur(origine(), "Vents maximaux soutenus")).toBe("120 nœuds (140 mph)");
    expect(valeur(origine(), "Pression centrale")).toBe("948 mb");
    expect(valeur(origine(), "Déplacement")).toBe("285° à 12 mph");
  });

  it("indique un système stationnaire", () => {
    render(<FicheSysteme langue="fr" systeme={systeme({ deplacement: { directionDeg: 0, vitesseMph: 0 } })} />);

    expect(valeur(mesures(), "Déplacement")).toBe("Stationnaire");
    expect(valeur(origine(), "Déplacement")).toBe("0 mph");
  });

  it("signale un déplacement non communiqué par le NHC", () => {
    render(<FicheSysteme langue="fr" systeme={systeme({ deplacement: undefined })} />);

    expect(valeur(mesures(), "Déplacement")).toBe("Non communiqué par le NHC");
    expect(valeur(origine(), "Déplacement")).toBe("Non communiqué");
  });

  it("n'affiche pas de catégorie Saffir-Simpson pour une tempête tropicale", () => {
    render(<FicheSysteme langue="fr" systeme={systeme({ nom: "Leah", classification: "TS", ventKt: 45 })} />);

    expect(screen.getByText("Tempête tropicale")).toBeInTheDocument();
    expect(valeur(mesures(), "Vents maximaux soutenus")).toBe("85 km/h");
  });

  it("cite le numéro et l'heure de l'avis NHC, avec un lien vers l'avis officiel", () => {
    render(<FicheSysteme langue="fr" systeme={systeme()} />);

    expect(
      screen.getByText(/Source : NHC, avis n° 14 du 10 septembre à 11 h 00 \(heure des Antilles françaises\)/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Avis complet (NHC), avis n° 14, en anglais" })).toHaveAttribute(
      "href",
      "https://www.nhc.noaa.gov/text/MIATCPAT1.shtml",
    );
  });

  it("renvoie vers le site du NHC quand le flux ne donne pas l'adresse de l'avis", () => {
    const { avis } = systeme();
    render(<FicheSysteme langue="fr" systeme={systeme({ avis: { numero: avis.numero, emisLe: avis.emisLe } })} />);

    expect(screen.getByRole("link", { name: "Avis complet (NHC), en anglais" })).toHaveAttribute(
      "href",
      "https://www.nhc.noaa.gov/",
    );
  });

  it("partage le résumé officiel du système avec un lien sans langue (US-21)", async () => {
    const utilisateur = userEvent.setup();
    const share = vi.fn(async () => {});
    Object.defineProperty(navigator, "share", { configurable: true, value: share });
    vi.useFakeTimers({ now: new Date("2026-09-10T17:00:00.000Z"), toFake: ["Date"] });
    render(<FicheSysteme langue="fr" systeme={systeme()} />);

    await utilisateur.click(screen.getByRole("button", { name: "Partager cette alerte" }));

    expect(share).toHaveBeenCalledWith({
      title: "Ouragan Kyle · Siklon",
      text: expect.stringMatching(/^Partagé le 10 septembre à 13 h 00 [^.]+\. Ouragan Kyle \(cat\. 4\) : vents maximaux de 220 km\/h, .* avis n° 14 du 10 septembre à 11 h 00/),
      url: `${window.location.origin}/systemes/al112026`,
    });
    vi.useRealTimers();
    Object.defineProperty(navigator, "share", { configurable: true, value: undefined });
  });
});

// Refonte G (#206, livraison 1) : en-tête, carte, quatre chiffres, îles, chronologie, valeurs d'origine, actions.
describe("FicheSysteme en mise en page G (#206)", () => {
  const maintenant = new Date("2026-09-10T17:00:00.000Z");

  it("met le nom en titre, sa catégorie à côté, puis l'heure de l'avis NHC et son ancienneté", () => {
    render(<FicheSysteme langue="fr" systeme={systeme()} maintenant={maintenant} />);

    const entete = screen.getByRole("heading", { level: 1, name: "Kyle" }).closest("header") as HTMLElement;
    expect(within(entete).getByText("Ouragan de catégorie 4")).toBeInTheDocument();
    expect(within(entete).getByText("Avis NHC n° 14 · 10 septembre à 11 h 00 · il y a 2 h")).toBeInTheDocument();
  });

  it.each([
    ["2026-09-10T15:40:00.000Z", "il y a moins d'une heure"],
    ["2026-09-12T03:00:00.000Z", "il y a 36 h"],
    ["2026-09-13T16:00:00.000Z", "il y a 3 jours"],
  ])("dit l'ancienneté de l'avis à %s : « %s »", (heure, anciennete) => {
    render(<FicheSysteme langue="fr" systeme={systeme()} maintenant={new Date(heure)} />);

    expect(screen.getByText(`Avis NHC n° 14 · 10 septembre à 11 h 00 · ${anciennete}`)).toBeInTheDocument();
  });

  it("enchaîne carte, quatre chiffres, « Pour vos îles », chronologie, valeurs d'origine, puis les actions et la source", () => {
    render(
      <FicheSysteme
        langue="fr"
        systeme={systeme()}
        maintenant={maintenant}
        carte={<div role="region" aria-label="Carte" />}
        pourVosIles={<section aria-label="Pour vos îles" />}
        chronologie={<section aria-label="Chronologie" />}
        partage={<button type="button">Partager</button>}
      />,
    );

    const ordre = [
      screen.getByRole("region", { name: "Carte" }),
      mesures(),
      screen.getByRole("region", { name: "Pour vos îles" }),
      screen.getByRole("region", { name: "Chronologie" }),
      origine(),
      screen.getByRole("link", { name: /Avis complet \(NHC\)/ }),
      screen.getByRole("button", { name: "Partager" }),
      screen.getByText(/^Source : NHC, avis n° 14/),
    ];
    for (let i = 1; i < ordre.length; i++) {
      expect(ordre[i - 1]!.compareDocumentPosition(ordre[i]!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    }
  });

  it("donne les quatre chiffres en lignes, avec la flèche du déplacement orientée vers sa direction", () => {
    const { container } = render(<FicheSysteme langue="fr" systeme={systeme()} maintenant={maintenant} />);

    expect(within(mesures()).getAllByRole("definition")).toHaveLength(4);
    expect(container.querySelector("[data-fleche]")).toHaveAttribute("transform", "rotate(285 12 12)");
  });

  it("sans déplacement communiqué, ne dessine pas de flèche", () => {
    const { container } = render(<FicheSysteme langue="fr" systeme={systeme({ deplacement: undefined })} maintenant={maintenant} />);

    expect(container.querySelector("[data-fleche]")).toBeNull();
  });

  it("garde par défaut un bouton de partage rond de 52 px, nommé pour les lecteurs d'écran", () => {
    render(<FicheSysteme langue="fr" systeme={systeme()} maintenant={maintenant} />);

    const bouton = screen.getByRole("button", { name: "Partager cette alerte" });
    expect(bouton).toHaveClass("size-13", "rounded-full");
    expect(screen.getByRole("link", { name: /Avis complet \(NHC\)/ })).toHaveClass("min-h-13");
  });

  it("en anglais : catégorie, heure de l'avis et ancienneté", () => {
    render(<FicheSysteme langue="en" systeme={systeme()} maintenant={maintenant} />);

    expect(screen.getByText("Category 4 hurricane")).toBeInTheDocument();
    expect(screen.getByText("NHC advisory 14 · 10 September at 11:00 am · 2 h ago")).toBeInTheDocument();
  });
});

describe("FicheSysteme en anglais (US-10)", () => {
  const mesuresEn = () => screen.getByRole("region", { name: "Intensity and movement" });
  const origineEn = () => screen.getByText("Original NHC values").closest("details") as HTMLElement;

  it("présente le système et ses mesures en anglais", () => {
    render(<FicheSysteme langue="en" systeme={systeme()} />);
    expect(screen.getByText("Category 4 hurricane")).toBeInTheDocument();
    expect(valeur(mesuresEn(), "Maximum sustained winds")).toBe("220 km/h");
    expect(valeur(mesuresEn(), "Central pressure")).toBe("948 hPa");
    expect(valeur(mesuresEn(), "Position")).toBe("16.8° N, 58.2° W");
    expect(valeur(mesuresEn(), "Movement")).toBe("Toward the west-northwest at 19 km/h");
  });

  it("donne les valeurs d'origine du NHC en anglais", () => {
    render(<FicheSysteme langue="en" systeme={systeme()} />);
    expect(valeur(origineEn(), "Maximum sustained winds")).toBe("120 knots (140 mph)");
    expect(valeur(origineEn(), "Central pressure")).toBe("948 mb");
    expect(valeur(origineEn(), "Movement")).toBe("285° at 12 mph");
    expect(
      within(origineEn()).getByText(
        "Siklon converts these values to metric units; winds are rounded to the nearest 5 km/h, as in NHC advisories.",
      ),
    ).toBeInTheDocument();
  });

  it("dit quand le déplacement manque ou est nul", () => {
    const { unmount } = render(<FicheSysteme langue="en" systeme={systeme({ deplacement: undefined })} />);
    expect(valeur(mesuresEn(), "Movement")).toBe("Not provided by the NHC");
    expect(valeur(origineEn(), "Movement")).toBe("Not provided");
    unmount();
    render(<FicheSysteme langue="en" systeme={systeme({ deplacement: { directionDeg: 0, vitesseMph: 0 } })} />);
    expect(valeur(mesuresEn(), "Movement")).toBe("Stationary");
  });

  it("cite l'avis et mène à l'avis officiel du NHC", () => {
    render(<FicheSysteme langue="en" systeme={systeme()} />);
    expect(
      screen.getByText("Source: NHC, advisory 14 issued 10 September at 11:00 am (Atlantic Standard Time, UTC−4)."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Full advisory (NHC), advisory 14" })).toHaveAttribute(
      "href",
      "https://www.nhc.noaa.gov/text/MIATCPAT1.shtml",
    );
  });

  it("sans adresse d'avis, mène au site du NHC", () => {
    render(<FicheSysteme langue="en" systeme={systeme({ avis: { numero: "14", emisLe: "2026-09-10T15:00:00.000Z" } })} />);
    expect(screen.getByRole("link", { name: "Full advisory (NHC)" })).toHaveAttribute(
      "href",
      "https://www.nhc.noaa.gov/",
    );
  });
});
