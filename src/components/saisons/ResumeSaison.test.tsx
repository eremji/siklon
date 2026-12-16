import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import type { BilanAffiche } from "@/lib/saisons/bilans";
import { ResumeSaison } from "./ResumeSaison";

// US-18, livraison 3 : une ligne de l'accueil qui résume la saison et mène à la page « Saisons ».
const bilan = { annee: 2026, tempetesNommees: 13, ouragans: 6, ouragansMajeurs: 2, systemes: [] };
const provisoire: BilanAffiche = {
  saison: { annee: 2026, enCours: false },
  etat: "ok",
  bilan,
  source: { type: "provisoire", misAJourLe: "2026-10-22T20:36:57.000Z", luLe: "2026-12-07T15:00:00.000Z" },
};
const hurdat2: BilanAffiche = { saison: { annee: 2026, enCours: false }, etat: "ok", bilan, source: { type: "hurdat2" } };

function afficher(affiche: BilanAffiche, langue: "fr" | "en" = "fr") {
  return render(
    <FournisseurLangue langue={langue}>
      <ResumeSaison affiche={affiche} versionHurdat2="2026-04-04" langue={langue} />
    </FournisseurLangue>,
  );
}

describe("ResumeSaison", () => {
  it("mène au bilan par une ligne qui compte tempêtes et ouragans", () => {
    afficher(provisoire);
    expect(screen.getByRole("link", { name: "Saison 2026 : 13 tempêtes nommées, dont 6 ouragans" })).toHaveAttribute(
      "href",
      "/fr/saisons",
    );
  });

  it("cite les données provisoires du NHC et l'heure de leur mise à jour", () => {
    afficher(provisoire);
    expect(
      screen.getByText(
        "Source : « best tracks » provisoires du National Hurricane Center (NHC), mis à jour le 22 octobre 2026 à 20 h 36 UTC.",
      ),
    ).toBeInTheDocument();
  });

  it("cite HURDAT2 et sa version", () => {
    afficher(hurdat2);
    expect(screen.getByText("Source : base HURDAT2 du National Hurricane Center (NHC), version du 4 avril 2026.")).toBeInTheDocument();
  });

  it("en anglais", () => {
    afficher(provisoire, "en");
    expect(screen.getByRole("link", { name: "2026 season: 13 named storms, including 6 hurricanes" })).toHaveAttribute(
      "href",
      "/en/saisons",
    );
  });

  it("n'affiche rien si le bilan est indisponible", () => {
    const { container } = afficher({ saison: { annee: 2026, enCours: false }, etat: "indisponible" });
    expect(container).toBeEmptyDOMElement();
  });
});
