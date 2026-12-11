import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trouverIle } from "@/lib/iles";
import points from "@/lib/nhc/__fixtures__/prevision-at1-points.json";
import type { EtatFlux } from "@/lib/nhc/client";
import { lirePositionsPrevues } from "@/lib/nhc/positions";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { ResumeIle } from "./ResumeIle";

// US-14 : l'essentiel de chaque île suivie (vigilance, puis passage au plus près dit en mots, US-25).
const luLe = "2026-09-10T16:00:00.000Z";
// Heure du serveur à la requête : jeudi 10 septembre, 15 h aux Antilles.
const MAINTENANT = new Date("2026-09-10T19:00:00.000Z");
const guadeloupe = trouverIle("guadeloupe")!;
const dominique = trouverIle("dominique")!;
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
const flux: EtatFlux = { etat: "ok", systemes: [kyle], rejetes: 0, luLe };
const positions = { al112026: lirePositionsPrevues(points, "AT1")! };
const vigilanceOrange = {
  source: "meteo-france",
  etat: { etat: "ok", niveau: "orange", misAJour: "2026-09-10T14:00:00.000Z" },
} as const;

describe("ResumeIle", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date("2026-09-10T19:00:00.000Z") }));
  afterEach(() => vi.useRealTimers());

  it("titre la région du nom de l'île, en titre de section sous le logo de l'accueil", () => {
    render(<ResumeIle maintenant={MAINTENANT} langue="fr" ile={guadeloupe} vigilance={vigilanceOrange} flux={flux} positions={positions} />);

    const region = screen.getByRole("region", { name: "Guadeloupe" });
    expect(within(region).getByRole("heading", { level: 2, name: "Guadeloupe" })).toBeInTheDocument();
    expect(within(region).queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
  });

  it("affiche le niveau de vigilance Météo-France, avec sa source et son heure de mise à jour", () => {
    render(<ResumeIle maintenant={MAINTENANT} langue="fr" ile={guadeloupe} vigilance={vigilanceOrange} flux={flux} positions={positions} />);

    const region = screen.getByRole("region", { name: "Guadeloupe" });
    expect(within(region).getByText("Vigilance orange")).toBeInTheDocument();
    expect(within(region).getByText("Préparez-vous")).toBeInTheDocument();
    expect(region).toHaveTextContent(/Météo-France.*10 h 00/);
  });

  it("dit en mots quand le système passera au plus près, avec l'avis NHC qui le fonde (US-25)", () => {
    render(<ResumeIle maintenant={MAINTENANT} langue="fr" ile={guadeloupe} vigilance={vigilanceOrange} flux={flux} positions={positions} />);

    const menaces = screen.getByRole("list", { name: "Systèmes qui menacent Guadeloupe" });
    expect(
      within(menaces).getByRole("heading", {
        level: 3,
        name: "Kyle passera au plus près cette nuit, autour de 200 km au nord de Pointe-à-Pitre.",
      }),
    ).toBeInTheDocument();
    expect(menaces).toHaveTextContent("avis NHC n° 14");
    expect(menaces).not.toHaveTextContent(/Dans environ/);
  });

  it("donne la vigilance avant le passage", () => {
    render(<ResumeIle maintenant={MAINTENANT} langue="fr" ile={guadeloupe} vigilance={vigilanceOrange} flux={flux} positions={positions} />);

    const niveau = screen.getByText("Vigilance orange");
    const passage = screen.getByRole("heading", { level: 3, name: /^Kyle passera au plus près/ });
    expect(niveau.compareDocumentPosition(passage) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("pour une île sans vigilance Météo-France, affiche les watches/warnings NHC", () => {
    render(
      <ResumeIle
        maintenant={MAINTENANT}
        langue="fr"
        ile={dominique}
        vigilance={{ source: "nhc", etat: { etat: "ok", alertes: [], luLe } }}
        flux={{ etat: "ok", systemes: [], rejetes: 0, luLe }}
        positions={{}}
      />,
    );

    const region = screen.getByRole("region", { name: "Dominique" });
    expect(within(region).getByRole("heading", { level: 2, name: "Dominique" })).toBeInTheDocument();
    expect(within(region).getByText("Aucune veille ni aucun avertissement")).toBeInTheDocument();
    expect(within(region).getByText("Aucun système ne menace Dominique pour le moment.")).toBeInTheDocument();
    // US-12 : sans menace, l'heure de lecture du flux NHC date la réponse, comme sur la page de l'île.
    expect(region).toHaveTextContent("Flux NHC lu le 10 septembre à 12 h 00 (heure des Antilles françaises).");
  });

  it("mène à la page de l'île", () => {
    render(<ResumeIle maintenant={MAINTENANT} langue="fr" ile={guadeloupe} vigilance={vigilanceOrange} flux={flux} positions={positions} />);

    expect(screen.getByRole("link", { name: "Voir la page de Guadeloupe" })).toHaveAttribute(
      "href",
      "/fr/iles/guadeloupe",
    );
  });

  it("en anglais, titre et lien en anglais (US-10)", () => {
    render(<ResumeIle maintenant={MAINTENANT} langue="en" ile={guadeloupe} vigilance={vigilanceOrange} flux={flux} positions={positions} />);

    expect(screen.getByRole("heading", { level: 2, name: "Guadeloupe" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open the Guadeloupe page" })).toBeInTheDocument();
  });
});
