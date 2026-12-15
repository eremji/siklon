import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import { trouverIle } from "@/lib/iles";
import type { AlerteNhc } from "@/lib/nhc/alertes";
import points from "@/lib/nhc/__fixtures__/prevision-at1-points.json";
import type { EtatFlux } from "@/lib/nhc/client";
import { lirePositionsPrevues } from "@/lib/nhc/positions";
import type { SystemeActif } from "@/lib/nhc/systemes";
import type { AlerteIle } from "@/lib/partage/ile";
import { LigneIle } from "./LigneIle";

// US-27 (#200) : sous « Vos autres îles », une ligne compacte par île : niveau écrit sur sa couleur,
// nom, consigne, une ligne sur le système, source et heure ; la ligne ouvre la page de l'île.
const guadeloupe = trouverIle("guadeloupe")!;
const martinique = trouverIle("martinique")!;
const dominique = trouverIle("dominique")!;
const luLe = "2026-09-10T15:00:00.000Z";
// Kyle, avis n° 14 ; jeudi 10 septembre 2026, midi heure des Antilles.
const jeudiMidi = new Date("2026-09-10T16:00:00.000Z");
const kyle = { id: "al112026", nom: "Kyle" } as SystemeActif;
const prevision = lirePositionsPrevues(points, "AT1")!;
const actif: EtatFlux = { etat: "ok", systemes: [kyle], rejetes: 0, luLe };
const calme: EtatFlux = { etat: "ok", systemes: [], rejetes: 0, luLe };
const orange: AlerteIle = { source: "meteo-france", etat: { etat: "ok", niveau: "orange", misAJour: luLe } };
const avertissement: AlerteIle = {
  source: "nhc",
  etat: { etat: "ok", alertes: [{ code: "TWR", systeme: { id: "al112026", nom: "Kyle", classification: "HU", ventKt: 90 }, avis: { numero: "14", emisLe: luLe } } as AlerteNhc], luLe },
};

const rendu = (ile = guadeloupe, alerte: AlerteIle = orange, flux = actif, langue: "fr" | "en" = "fr") =>
  render(
    <FournisseurLangue langue={langue}>
      <ul>
        <LigneIle ile={ile} alerte={alerte} flux={flux} positions={{ al112026: prevision }} maintenant={jeudiMidi} langue={langue} />
      </ul>
    </FournisseurLangue>,
  );

describe("LigneIle", () => {
  it("ouvre la page de l'île et dit le niveau, le nom, la consigne, le passage du système et la source", () => {
    rendu();
    const ligne = screen.getByRole("link", { name: /Guadeloupe/ });
    expect(ligne).toHaveAttribute("href", "/fr/iles/guadeloupe");
    expect(screen.getByText("Vigilance orange")).toHaveClass("bg-vig-orange");
    expect(ligne).toHaveTextContent("Guadeloupe · Préparez-vous.");
    expect(ligne).toHaveTextContent(/Kyle passera au plus près cette nuit, .* de Pointe-à-Pitre\. Estimation Siklon, avis NHC n° 14\./);
    expect(ligne).toHaveTextContent(/Source : Météo-France, mise à jour du 10 septembre à 11 h 00/);
  });

  it("aucun système dans le rayon : la phrase qui le dit, en estimation Siklon", () => {
    rendu(martinique);
    expect(screen.getByRole("link", { name: /Martinique/ })).toHaveTextContent(
      "Aucun système ne doit passer à moins de 300 km de Fort-de-France d'ici 5 jours (estimation Siklon).",
    );
  });

  it("sans système actif : pas de ligne sur le système", () => {
    rendu(guadeloupe, orange, calme);
    expect(screen.getByRole("link", { name: /Guadeloupe/ })).not.toHaveTextContent(/système|Kyle/);
  });

  it("île hors Météo-France sous avertissement NHC : renvoie aux consignes de ses autorités", () => {
    rendu(dominique, avertissement);
    const ligne = screen.getByRole("link", { name: /Dominique/ });
    expect(screen.getByText("Avertissement de tempête tropicale")).toHaveClass("bg-nhc-twr");
    expect(ligne).toHaveTextContent("Dominique · Conditions attendues : suivez les consignes des autorités de Dominique.");
    expect(ligne).toHaveTextContent(/Source : NHC, données lues le /);
  });

  it("en anglais", () => {
    rendu(dominique, avertissement, actif, "en");
    expect(screen.getByRole("link", { name: /Dominica/ })).toHaveAttribute("href", "/en/iles/dominique");
    expect(screen.getByText("Tropical Storm Warning")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dominica/ })).toHaveTextContent(
      "Conditions expected: follow the instructions of the authorities of Dominica.",
    );
  });
});
