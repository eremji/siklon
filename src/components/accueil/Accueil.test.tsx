import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/[langue]/actions", () => ({ choisirIle: vi.fn() }));

import { trouverIle } from "@/lib/iles";
import type { EtatFlux } from "@/lib/nhc/client";
import type { SystemeActif } from "@/lib/nhc/systemes";
import type { AlerteIle } from "@/lib/partage/ile";
import { Accueil } from "./Accueil";

// US-24 (#197) : l'onglet Accueil, selon l'île du visiteur et l'activité dans l'Atlantique.
const guadeloupe = trouverIle("guadeloupe")!;
const martinique = trouverIle("martinique")!;
const luLe = "2026-12-07T14:00:00.000Z";
const maintenant = new Date(luLe);
const orange: AlerteIle = { source: "meteo-france", etat: { etat: "ok", niveau: "orange", misAJour: luLe } };
const calme: EtatFlux = { etat: "ok", systemes: [], rejetes: 0, luLe };
const kyle = { id: "al112026", nom: "Kyle" } as SystemeActif;
const actif: EtatFlux = { etat: "ok", systemes: [kyle], rejetes: 0, luLe };

describe("Accueil", () => {
  it("sans île, invite à choisir son île", () => {
    render(<Accueil iles={[]} compte={false} flux={calme} maintenant={maintenant} langue="fr" />);
    expect(screen.getByRole("heading", { level: 2, name: "Votre île" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Île" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ma checklist" })).toBeNull();
  });

  it("avec l'île choisie sans compte : le bloc, puis le moyen d'en changer", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} flux={calme} maintenant={maintenant} langue="fr" />);
    expect(screen.getByRole("region", { name: "Guadeloupe" })).toHaveTextContent("Préparez-vous.");
    expect(screen.getByText("Changer d'île")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Île" })).toHaveValue("guadeloupe");
  });

  it("avec un compte : un bloc par île suivie, sans choix d'île", () => {
    render(
      <Accueil
        iles={[{ ile: guadeloupe, alerte: orange }, { ile: martinique, alerte: orange }]}
        compte
        flux={calme}
        maintenant={maintenant}
        langue="fr"
      />,
    );
    expect(screen.getByRole("region", { name: "Guadeloupe" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Martinique" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("sans système actif : « Rien à signaler », conseil de saison et checklist de la première île", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} flux={calme} maintenant={maintenant} langue="fr" />);
    expect(screen.getByRole("heading", { name: "Rien à signaler" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ma checklist" })).toHaveAttribute("href", "/fr/iles/guadeloupe/checklist");
  });

  it("avec un système actif : pas de « Rien à signaler », un lien vers la carte", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} flux={actif} maintenant={maintenant} langue="fr" />);
    expect(screen.queryByRole("heading", { name: "Rien à signaler" })).toBeNull();
    expect(screen.getByRole("link", { name: "Voir la carte des systèmes actifs" })).toHaveAttribute("href", "/fr/carte");
  });

  it("flux NHC indisponible : ne dit pas « Rien à signaler »", () => {
    render(
      <Accueil iles={[]} compte={false} flux={{ etat: "indisponible", luLe }} maintenant={maintenant} langue="fr" />,
    );
    expect(screen.queryByRole("heading", { name: "Rien à signaler" })).toBeNull();
  });
});
