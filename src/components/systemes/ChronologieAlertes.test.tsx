import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { chronologieParIle } from "@/lib/chronologieAlertes";
import type { PeriodeAlerte } from "@/lib/db/historiqueAlertes";
import { ChronologieAlertes } from "./ChronologieAlertes";

const luLe = "2027-09-12T16:00:00.000Z";

function periode(ile: string, source: PeriodeAlerte["source"], niveau: string, debut: string, fin: string | null): PeriodeAlerte {
  return { ile, source, niveau, systemeId: "al052027", debut, fin };
}

const chronologie = chronologieParIle(
  [
    periode("guadeloupe", "meteo-france", "jaune", "2027-09-10T12:00:00.000Z", "2027-09-10T18:00:00.000Z"),
    periode("guadeloupe", "meteo-france", "orange", "2027-09-10T18:00:00.000Z", null),
    periode("dominique", "nhc", "TWA", "2027-09-10T09:00:00.000Z", "2027-09-11T09:00:00.000Z"),
    periode("dominique", "nhc", "HWA", "2027-09-10T15:00:00.000Z", "2027-09-11T09:00:00.000Z"),
  ],
  new Date(luLe),
);

describe("ChronologieAlertes", () => {
  it("donne, île par île, chaque niveau avec ses heures, sa durée et sa source", () => {
    render(<ChronologieAlertes langue="fr" chronologie={chronologie} luLe={luLe} />);

    expect(screen.getByRole("heading", { level: 2, name: "Chronologie des alertes" })).toBeInTheDocument();
    const guadeloupe = screen.getByRole("list", { name: "Guadeloupe" });
    const [jaune, orange] = within(guadeloupe).getAllByRole("listitem");
    expect(jaune).toHaveTextContent("Vigilance jaune");
    expect(jaune).toHaveTextContent("Du 10 septembre à 08 h 00 au 10 septembre à 14 h 00");
    expect(jaune).toHaveTextContent("Durée : 6 h");
    expect(jaune).toHaveTextContent("Source : vigilance Météo-France");
    expect(orange).toHaveTextContent("Vigilance orange");
    expect(orange).toHaveTextContent("Depuis le 10 septembre à 14 h 00, en cours");
    expect(orange).toHaveTextContent("Durée jusqu'ici : 1 jour 22 h");
  });

  it("îles sans vigilance Météo-France : seule l'alerte NHC la plus grave, avec le terme d'origine", () => {
    render(<ChronologieAlertes langue="fr" chronologie={chronologie} luLe={luLe} />);

    const dominique = within(screen.getByRole("list", { name: "Dominique" })).getAllByRole("listitem");
    expect(dominique.map((li) => li.querySelector("[data-niveau]")?.textContent)).toEqual([
      "Veille de tempête tropicale (Tropical Storm Watch)",
      "Veille d'ouragan (Hurricane Watch)",
    ]);
    expect(dominique[0]).toHaveTextContent("Source : NHC");
  });

  it("chaque niveau porte sa couleur de vigilance et son libellé écrit, jamais la couleur seule", () => {
    render(<ChronologieAlertes langue="fr" chronologie={chronologie} luLe={luLe} />);

    const niveaux = [...document.querySelectorAll("[data-niveau]")];
    expect(niveaux.map((n) => [n.getAttribute("data-niveau"), n.className.match(/bg-[\w-]+/)?.[0]])).toEqual([
      ["jaune", "bg-vig-jaune"],
      ["orange", "bg-vig-orange"],
      ["TWA", "bg-nhc-twa"],
      ["HWA", "bg-nhc-hwa"],
    ]);
    for (const niveau of niveaux) expect(niveau.textContent).not.toBe("");
  });

  it("dit que les alertes antérieures à l'enregistrement ne sont pas couvertes, et d'où viennent les heures", () => {
    render(<ChronologieAlertes langue="fr" chronologie={chronologie} luLe={luLe} />);

    expect(
      screen.getByText("Enregistrées par Siklon depuis le 4 décembre 2026 : les alertes antérieures ne sont pas couvertes."),
    ).toBeInTheDocument();
    expect(screen.getByText(/Historique lu le 12 septembre à 12 h 00 \(heure des Antilles françaises\)/)).toBeInTheDocument();
  });

  it("sans alerte enregistrée pour ce système, le dit, avec la mention de couverture", () => {
    render(<ChronologieAlertes langue="fr" chronologie={[]} luLe={luLe} />);

    expect(screen.getByText("Aucune alerte enregistrée pour ce système.")).toBeInTheDocument();
    expect(screen.getByText(/les alertes antérieures ne sont pas couvertes/)).toBeInTheDocument();
  });

  it("historique illisible : le dit sans rien inventer", () => {
    render(<ChronologieAlertes langue="fr" chronologie={null} luLe={luLe} />);

    expect(screen.getByText("L'historique des alertes est momentanément indisponible.")).toBeInTheDocument();
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("en anglais", () => {
    render(<ChronologieAlertes langue="en" chronologie={chronologie} luLe={luLe} />);

    expect(screen.getByRole("heading", { level: 2, name: "Alert timeline" })).toBeInTheDocument();
    const [jaune, orange] = within(screen.getByRole("list", { name: "Guadeloupe" })).getAllByRole("listitem");
    expect(jaune).toHaveTextContent("From 10 September at 8:00 am to 10 September at 2:00 pm");
    expect(jaune).toHaveTextContent("Duration: 6 hr");
    expect(orange).toHaveTextContent("Since 10 September at 2:00 pm, ongoing");
    expect(within(screen.getByRole("list", { name: "Dominica" })).getAllByRole("listitem")[1]).toHaveTextContent("Hurricane Watch");
    expect(screen.getByText("Recorded by Siklon since 4 December 2026: earlier alerts are not covered.")).toBeInTheDocument();
  });
});
