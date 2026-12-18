import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import { trouverIle } from "@/lib/iles";
import type { Menace } from "@/lib/nhc/menace";
import type { SystemeActif } from "@/lib/nhc/systemes";
import type { AlerteIle } from "@/lib/partage/ile";
import { EnTeteAlerteIle } from "./EnTeteAlerteIle";

// #191 : la page d'une île en alerte le dit en haut de page, aux couleurs de la vigilance.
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
const menace: Menace<SystemeActif> = {
  systeme: kyle,
  passage: { heure: "2026-09-11T07:00:00.000Z", distanceKm: 40 },
  avis: { numero: "14", emisLe: "2026-09-10T15:00:00.000Z" },
};
const vigilance = (niveau: "vert" | "jaune" | "orange" | "rouge"): AlerteIle => ({
  source: "meteo-france",
  etat: { etat: "ok", niveau, misAJour: "2026-09-10T14:00:00.000Z" },
});
const avertissementOuragan: AlerteIle = {
  source: "nhc",
  etat: {
    etat: "ok",
    luLe: "2026-09-10T16:00:00.000Z",
    alertes: [{ code: "HWR", systeme: kyle, avis: { numero: "14", emisLe: "2026-09-10T15:00:00.000Z" } }],
  },
};

function entete() {
  return screen.getByRole("banner");
}

describe("EnTeteAlerteIle", () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date("2026-09-10T19:00:00.000Z") }));
  afterEach(() => vi.useRealTimers());

  it("affiche en haut de page la vigilance Météo-France en toutes lettres, sa source et son heure", () => {
    render(<EnTeteAlerteIle ile={guadeloupe} alerte={vigilance("orange")} menaces={[]} langue="fr" />);

    expect(within(entete()).getByRole("heading", { level: 1, name: "Guadeloupe" })).toBeInTheDocument();
    expect(within(entete()).getByText("Vigilance orange")).toBeInTheDocument();
    expect(within(entete()).getByText("Préparez-vous")).toBeInTheDocument();
    expect(entete()).toHaveTextContent(/Source : Météo-France, mise à jour du 10 septembre à 10 h 00/);
  });

  it("prend la couleur de la vigilance en cours", () => {
    render(<EnTeteAlerteIle ile={guadeloupe} alerte={vigilance("rouge")} menaces={[]} langue="fr" />);

    expect(entete()).toHaveClass("bg-vig-rouge", "text-on-vig-fonce");
  });

  it("affiche l'avertissement NHC d'une île non française, avec son terme d'origine, sa source et son heure", () => {
    render(<EnTeteAlerteIle ile={dominique} alerte={avertissementOuragan} menaces={[]} langue="fr" />);

    expect(entete()).toHaveClass("bg-nhc-hwr", "text-on-vig-fonce");
    expect(within(entete()).getByText("Avertissement d'ouragan")).toBeInTheDocument();
    expect(within(entete()).getByText("(Hurricane Warning)")).toBeInTheDocument();
    expect(entete()).toHaveTextContent(/Source : NHC, données lues le 10 septembre à 12 h 00/);
  });

  it("dit en mots quand le cyclone passera au plus près, comme une estimation fondée sur l'avis NHC", () => {
    render(<EnTeteAlerteIle ile={dominique} alerte={avertissementOuragan} menaces={[menace]} langue="fr" />);

    expect(entete()).toHaveTextContent("Kyle passera au plus près cette nuit (estimation Siklon, avis NHC n° 14).");
  });

  it("n'annonce pas de passage quand l'heure estimée du passage est atteinte", () => {
    vi.setSystemTime(new Date("2026-09-11T08:00:00.000Z"));
    render(<EnTeteAlerteIle ile={dominique} alerte={avertissementOuragan} menaces={[menace]} langue="fr" />);

    expect(entete()).not.toHaveTextContent("passera au plus près");
  });

  it("mène en un geste au fil des alertes de l'île (onglet Alertes, #206) et à la checklist", () => {
    render(<EnTeteAlerteIle ile={guadeloupe} alerte={vigilance("jaune")} menaces={[]} langue="fr" />);

    expect(within(entete()).getByRole("link", { name: "Voir le fil des alertes" })).toHaveAttribute(
      "href",
      "/fr/alertes?ile=guadeloupe",
    );
    expect(within(entete()).getByRole("link", { name: "Checklist de préparation" })).toHaveAttribute(
      "href",
      "/fr/iles/guadeloupe/checklist",
    );
  });

  it("signale une vigilance gardée après une mise à jour en échec", () => {
    const ancienne: AlerteIle = {
      source: "meteo-france",
      etat: { etat: "ok", niveau: "jaune", misAJour: "2026-09-10T14:00:00.000Z", echecLe: "2026-09-10T18:00:00.000Z" },
    };
    render(<EnTeteAlerteIle ile={guadeloupe} alerte={ancienne} menaces={[]} langue="fr" />);

    expect(entete()).toHaveTextContent("La mise à jour de la vigilance Météo-France a échoué.");
  });

  it("est traduit en anglais, en gardant le terme d'origine de Météo-France", () => {
    render(
      <FournisseurLangue langue="en">
        <EnTeteAlerteIle ile={guadeloupe} alerte={vigilance("orange")} menaces={[menace]} langue="en" />
      </FournisseurLangue>,
    );

    expect(within(entete()).getByText("Orange vigilance")).toBeInTheDocument();
    expect(within(entete()).getByText("(Vigilance orange · Préparez-vous)")).toBeInTheDocument();
    expect(entete()).toHaveTextContent("Kyle will pass closest tonight (Siklon estimate, NHC advisory 14).");
    expect(within(entete()).getByRole("link", { name: "See the alert feed" })).toHaveAttribute(
      "href",
      "/en/alertes?ile=guadeloupe",
    );
  });

  it.each<[string, AlerteIle]>([
    ["vigilance verte", vigilance("vert")],
    ["vigilance indisponible", { source: "meteo-france", etat: { etat: "indisponible" } }],
    ["aucune alerte NHC", { source: "nhc", etat: { etat: "ok", luLe: "2026-09-10T16:00:00.000Z", alertes: [] } }],
    ["alertes NHC indisponibles", { source: "nhc", etat: { etat: "indisponible", luLe: "2026-09-10T16:00:00.000Z" } }],
  ])("sans alerte (%s), garde le titre simple, sans couleur de vigilance", (_cas, alerte) => {
    render(<EnTeteAlerteIle ile={guadeloupe} alerte={alerte} menaces={[menace]} langue="fr" />);

    expect(screen.getByRole("heading", { level: 1, name: "Guadeloupe" })).toBeInTheDocument();
    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("sans alerte : le nom de l'île seul, en titre d'écran G (#206)", () => {
    render(<EnTeteAlerteIle ile={guadeloupe} alerte={vigilance("vert")} menaces={[]} langue="fr" />);

    expect(screen.queryByRole("banner")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Guadeloupe" })).toHaveClass("font-extrabold", "text-[32px]");
  });

  it("en alerte : le nom de l'île de l'en-tête coloré, en titre d'écran G (#206)", () => {
    render(<EnTeteAlerteIle ile={guadeloupe} alerte={vigilance("orange")} menaces={[]} langue="fr" />);

    expect(within(entete()).getByRole("heading", { level: 1, name: "Guadeloupe" })).toHaveClass("font-extrabold", "text-[32px]");
  });
});
