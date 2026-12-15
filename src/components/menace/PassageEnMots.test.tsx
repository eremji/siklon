import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import { trouverIle } from "@/lib/iles";
import points from "@/lib/nhc/__fixtures__/prevision-at1-points.json";
import { lirePositionsPrevues } from "@/lib/nhc/positions";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { PassageEnMots } from "./PassageEnMots";

// US-25 (#198) : Kyle (avis n° 14) et la Guadeloupe. Entrée sous 300 km jeudi vers 14 h 30, plus près
// vendredi vers 3 h 15 (environ 180 km au nord), sortie vendredi vers 17 h 45, heure des Antilles.
const guadeloupe = trouverIle("guadeloupe")!;
const prevision = lirePositionsPrevues(points, "AT1")!;
const kyle = { id: "al112026", nom: "Kyle", classification: "HU", ventKt: 120 } as SystemeActif;
const JEUDI_12H = new Date("2026-09-10T16:00:00.000Z");
const JEUDI_20H = new Date("2026-09-11T00:00:00.000Z");
const SAMEDI_MIDI = new Date("2026-09-12T16:00:00.000Z");

const etapes = () => within(screen.getByRole("list", { name: /chronologie|timeline/i })).getAllByRole("listitem");

describe("PassageEnMots", () => {
  it("dit en mots quand Kyle passera au plus près, puis la chronologie et l'heure exacte", () => {
    render(<PassageEnMots ile={guadeloupe} systeme={kyle} prevision={prevision} maintenant={JEUDI_12H} langue="fr" />);

    const bloc = screen.getByRole("region", { name: /Kyle passera au plus près/ });
    expect(within(bloc).getByText("Estimation Siklon · Guadeloupe")).toBeInTheDocument();
    expect(within(bloc).getByRole("heading", { level: 2 })).toHaveTextContent(
      "Kyle passera au plus près cette nuit, autour de 200 km au nord de Pointe-à-Pitre.",
    );
    expect(etapes().map((etape) => etape.textContent)).toEqual([
      "Cet après-midiKyle s'approche à moins de 300 km",
      "Cette nuitAu plus près, autour de 200 km au nord",
      "Demain après-midiIl s'éloigne à plus de 300 km",
    ]);
    expect(within(bloc).getByText("Au plus près : vendredi 11 sept. vers 3 h · environ 180 km de Pointe-à-Pitre")).toBeInTheDocument();
  });

  it("garde toujours la phrase d'incertitude et l'avis NHC d'origine avec son heure", () => {
    render(<PassageEnMots ile={guadeloupe} systeme={kyle} prevision={prevision} maintenant={JEUDI_12H} langue="fr" />);

    expect(
      screen.getByText(
        "La trajectoire peut encore changer de plusieurs dizaines de kilomètres. D'après l'avis NHC n° 14 du 10 septembre à 11 h 00 (heure locale).",
      ),
    ).toBeInTheDocument();
  });

  it("marque l'étape en cours « Maintenant », avec la distance du moment arrondie au-dessus", () => {
    render(<PassageEnMots ile={guadeloupe} systeme={kyle} prevision={prevision} maintenant={JEUDI_20H} langue="fr" />);

    const [maintenant, ...suite] = etapes();
    expect(maintenant).toHaveAttribute("aria-current", "step");
    expect(maintenant).toHaveTextContent(/^MaintenantKyle est à moins de \d+ km$/);
    expect(suite.map((etape) => etape.getAttribute("aria-current"))).toEqual([null, null]);
  });

  it("après la sortie du rayon, dit que Kyle s'éloigne", () => {
    render(<PassageEnMots ile={guadeloupe} systeme={kyle} prevision={prevision} maintenant={SAMEDI_MIDI} langue="fr" />);

    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Kyle s'éloigne de Pointe-à-Pitre.");
    expect(etapes().map((etape) => etape.textContent)).toEqual(["MaintenantKyle s'éloigne, à plus de 300 km"]);
  });

  it("en anglais", () => {
    render(
      <FournisseurLangue langue="en">
        <PassageEnMots ile={guadeloupe} systeme={kyle} prevision={prevision} maintenant={JEUDI_12H} langue="en" />
      </FournisseurLangue>,
    );

    expect(screen.getByText("Siklon estimate · Guadeloupe")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      "Kyle will pass closest tonight, about 200 km to the north of Pointe-à-Pitre.",
    );
    expect(etapes().map((etape) => etape.textContent)).toEqual([
      "This afternoonKyle comes within 300 km",
      "TonightClosest approach, about 200 km to the north",
      "Tomorrow afternoonIt moves more than 300 km away",
    ]);
    expect(screen.getByText("Closest: Friday 11 Sept around 3 am · about 180 km from Pointe-à-Pitre")).toBeInTheDocument();
    expect(screen.getByText(/^The track can still shift by several tens of kilometers\. Based on NHC advisory 14 issued /)).toBeInTheDocument();
  });

  // #231 : deux îles suivies menacées par le même système affichent chacune leur bloc sur la même page.
  it("donne à chaque bloc un identifiant unique et son propre nom accessible, même pour le même système", () => {
    const saintMartin = trouverIle("saint-martin")!;
    render(
      <>
        <PassageEnMots ile={guadeloupe} systeme={kyle} prevision={prevision} maintenant={JEUDI_12H} langue="fr" />
        <PassageEnMots ile={saintMartin} systeme={kyle} prevision={prevision} maintenant={JEUDI_12H} langue="fr" />
      </>,
    );

    const blocs = screen.getAllByRole("region");
    expect(blocs).toHaveLength(2);
    const [premier, second] = blocs.map((bloc) => bloc.getAttribute("aria-labelledby")!);
    expect(premier).not.toBe(second);
    expect(document.querySelectorAll(`[id="${premier}"]`)).toHaveLength(1);
    expect(document.querySelectorAll(`[id="${second}"]`)).toHaveLength(1);
    expect(blocs[0]).toHaveAccessibleName(/Pointe-à-Pitre/);
    expect(blocs[1]).toHaveAccessibleName(/Marigot/);
  });
});
