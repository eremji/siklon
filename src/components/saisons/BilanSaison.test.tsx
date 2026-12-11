import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import type { BilanAffiche } from "@/lib/saisons/bilans";
import { BilanSaison } from "./BilanSaison";

const isaias = {
  id: "AL092026",
  nom: "ISAIAS",
  debut: new Date("2026-10-06T18:00:00Z"),
  fin: new Date("2026-10-11T12:00:00Z"),
  ventMaxKt: 105,
  categorie: 3 as const,
  iles: [],
  trace: [{ lat: 14, lon: -45 }, { lat: 20, lon: -60 }, { lat: 30, lon: -65 }],
  pointMax: { lat: 20, lon: -60 },
};
const dolly = {
  id: "AL042026",
  nom: "DOLLY",
  debut: new Date("2026-08-27T06:00:00Z"),
  fin: new Date("2026-08-31T12:00:00Z"),
  ventMaxKt: 35,
  categorie: 0 as const,
  iles: ["saint-martin", "porto-rico"],
  trace: [{ lat: 16, lon: -58 }, { lat: 18, lon: -63 }, { lat: 19, lon: -67 }],
  pointMax: { lat: 18, lon: -63 },
};

const provisoire: BilanAffiche = {
  saison: { annee: 2026, enCours: false },
  etat: "ok",
  bilan: { annee: 2026, tempetesNommees: 16, ouragans: 1, ouragansMajeurs: 3, systemes: [dolly, isaias] },
  source: { type: "provisoire", misAJourLe: "2026-10-22T20:36:57.000Z", luLe: "2026-12-07T15:00:00.000Z" },
};

function afficher(affiche: BilanAffiche, actifs: string[] = [], langue: "fr" | "en" = "fr") {
  return render(
    <FournisseurLangue langue={langue}>
      <BilanSaison langue={langue} affiche={affiche} versionHurdat2="2026-04-04" actifs={new Set(actifs)} />
    </FournisseurLangue>,
  );
}

describe("BilanSaison", () => {
  it("titre la saison et dit si elle est en cours ou terminée", () => {
    afficher(provisoire);
    const section = screen.getByRole("region", { name: "Saison 2026" });
    expect(within(section).getByText("Terminée")).toBeInTheDocument();
  });

  it("compare chaque compteur à la moyenne, en toutes lettres", () => {
    afficher(provisoire);
    const compteurs = screen.getByRole("list", { name: "Bilan de la saison 2026" });
    const lignes = within(compteurs).getAllByRole("listitem").map((l) => l.textContent);
    expect(lignes).toEqual([
      "16tempêtes nommées2 de plus que la moyenne (14)",
      "1ouragan6 de moins que la moyenne (7)",
      "3ouragans majeursAutant que la moyenne (3)",
    ]);
  });

  it("marque une saison absente de HURDAT2 comme provisoire et cite sa source avec l'heure du NHC", () => {
    afficher(provisoire);
    expect(screen.getByText("Données provisoires")).toBeInTheDocument();
    expect(
      screen.getByText(
        "Source : « best tracks » provisoires du National Hurricane Center (NHC), mis à jour le 22 octobre 2026 à 20 h 36 UTC.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Best tracks provisoires sur le serveur du NHC" })).toHaveAttribute(
      "href",
      "https://ftp.nhc.noaa.gov/atcf/btk/",
    );
  });

  it("cite la version HURDAT2 d'une saison publiée, sans la dire provisoire", () => {
    afficher({ ...provisoire, source: { type: "hurdat2" } });
    expect(screen.queryByText("Données provisoires")).not.toBeInTheDocument();
    expect(
      screen.getByText("Source : base HURDAT2 du National Hurricane Center (NHC), version du 4 avril 2026."),
    ).toBeInTheDocument();
  });

  it("liste chaque système avec ses dates, son intensité maximale et les îles approchées", () => {
    afficher(provisoire);
    const systemes = within(screen.getByRole("list", { name: "Systèmes de la saison 2026" })).getAllByRole("listitem");
    expect(systemes).toHaveLength(2);
    expect(within(systemes[0]).getByRole("link", { name: /^Dolly/ })).toHaveAttribute("href", "/fr/historique/AL042026");
    expect(systemes[0]).toHaveTextContent("Tempête · 65 km/h (35 nœuds)");
    expect(systemes[0]).toHaveTextContent("Près de Saint-Martin et Porto Rico");
    expect(systemes[1]).toHaveTextContent("Ouragan de catégorie 3 · 194 km/h (105 nœuds)");
  });

  it("montre la carte des trajectoires de la saison entre les compteurs et la liste", () => {
    afficher(provisoire);
    const carte = screen.getByRole("img", { name: "Carte des trajectoires de la saison 2026, 2 systèmes nommés" });
    const liste = screen.getByRole("heading", { name: "Systèmes de la saison 2026" });
    const compteurs = screen.getByRole("list", { name: "Bilan de la saison 2026" });
    expect(compteurs.compareDocumentPosition(carte) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(carte.compareDocumentPosition(liste) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("ouvre la fiche du système actif plutôt que sa fiche historique", () => {
    afficher(provisoire, ["al092026"]);
    const lien = screen.getByRole("link", { name: /^Isaias/ });
    expect(lien).toHaveAttribute("href", "/fr/systemes/al092026");
    expect(lien).toHaveTextContent("Actif");
  });

  it("annonce une saison sans tempête nommée", () => {
    afficher({ ...provisoire, bilan: { ...provisoire.bilan, systemes: [] } });
    expect(screen.getByText("Aucune tempête nommée.")).toBeInTheDocument();
  });

  it("annonce un bilan indisponible sans faire disparaître la saison", () => {
    afficher({ saison: { annee: 2027, enCours: true }, etat: "indisponible" });
    const section = screen.getByRole("region", { name: "Saison 2027" });
    expect(within(section).getByText("En cours")).toBeInTheDocument();
    expect(within(section).getByRole("alert")).toHaveTextContent("Le bilan de la saison 2027 est momentanément indisponible.");
  });

  it("parle anglais sur une page en anglais", () => {
    afficher(provisoire, [], "en");
    expect(screen.getByRole("region", { name: "2026 season" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Dolly/ })).toHaveAttribute("href", "/en/historique/AL042026");
  });
});
