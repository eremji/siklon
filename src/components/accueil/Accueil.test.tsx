import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/[langue]/actions", () => ({ choisirIle: vi.fn() }));

import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import { trouverIle } from "@/lib/iles";
import points from "@/lib/nhc/__fixtures__/prevision-at1-points.json";
import type { EtatFlux } from "@/lib/nhc/client";
import { lirePositionsPrevues } from "@/lib/nhc/positions";
import type { SystemeActif } from "@/lib/nhc/systemes";
import type { Changement } from "@/lib/fil/changements";
import type { AlerteIle } from "@/lib/partage/ile";
import { Accueil } from "./Accueil";

// US-24 (#197) : l'onglet Accueil, selon l'île du visiteur et l'activité dans l'Atlantique.
const guadeloupe = trouverIle("guadeloupe")!;
const martinique = trouverIle("martinique")!;
const luLe = "2026-12-07T14:00:00.000Z";
const maintenant = new Date(luLe);
const orange: AlerteIle = { source: "meteo-france", etat: { etat: "ok", niveau: "orange", misAJour: luLe } };
const rouge: AlerteIle = { source: "meteo-france", etat: { etat: "ok", niveau: "rouge", misAJour: luLe } };
const calme: EtatFlux = { etat: "ok", systemes: [], rejetes: 0, luLe };
const kyle = { id: "al112026", nom: "Kyle" } as SystemeActif;
const actif: EtatFlux = { etat: "ok", systemes: [kyle], rejetes: 0, luLe };

describe("Accueil", () => {
  it("sans île, invite à choisir son île", () => {
    render(<Accueil iles={[]} compte={false} gestes={null} flux={calme} positions={{}} maintenant={maintenant} langue="fr" />);
    expect(screen.getByRole("heading", { level: 2, name: "Votre île" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Île" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ma checklist" })).toBeNull();
  });

  it("avec l'île choisie sans compte : le bloc, puis le moyen d'en changer", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={calme} positions={{}} maintenant={maintenant} langue="fr" />);
    expect(screen.getByRole("region", { name: "Guadeloupe" })).toHaveTextContent("Préparez-vous.");
    expect(screen.getByText("Changer d'île")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Île" })).toHaveValue("guadeloupe");
  });

  it("avec un compte : un bloc par île suivie, sans choix d'île", () => {
    render(
      <Accueil
        iles={[{ ile: guadeloupe, alerte: orange }, { ile: martinique, alerte: orange }]}
        compte
        gestes={null}
        flux={calme}
        positions={{}} maintenant={maintenant}
        langue="fr"
      />,
    );
    expect(screen.getByRole("region", { name: "Guadeloupe" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Martinique" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("sans système actif : « Rien à signaler », conseil de saison et checklist de la première île", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={calme} positions={{}} maintenant={maintenant} langue="fr" />);
    expect(screen.getByRole("heading", { name: "Rien à signaler" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ma checklist" })).toHaveAttribute("href", "/fr/iles/guadeloupe/checklist");
  });

  it("avec un système actif : pas de « Rien à signaler », un lien vers la carte", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={actif} positions={{}} maintenant={maintenant} langue="fr" />);
    expect(screen.queryByRole("heading", { name: "Rien à signaler" })).toBeNull();
    expect(screen.getByRole("link", { name: "Voir la carte des systèmes actifs" })).toHaveAttribute("href", "/fr/carte");
  });

  it("flux NHC indisponible : ne dit pas « Rien à signaler »", () => {
    render(
      <Accueil iles={[]} compte={false} gestes={null} flux={{ etat: "indisponible", luLe }} positions={{}} maintenant={maintenant} langue="fr" />,
    );
    expect(screen.queryByRole("heading", { name: "Rien à signaler" })).toBeNull();
  });
});

describe("Accueil avec des systèmes actifs : le passage dit en mots (US-25)", () => {
  // Kyle, avis n° 14 ; jeudi 10 septembre 2026, midi heure des Antilles.
  const prevision = lirePositionsPrevues(points, "AT1")!;
  const jeudiMidi = new Date("2026-09-10T16:00:00.000Z");
  const leah = { id: "al122026", nom: "Leah" } as SystemeActif;
  // Leah suit la trajectoire de Kyle, un demi-degré plus au nord : elle menace aussi la Guadeloupe, de plus loin.
  const previsionLeah = { ...prevision, positions: prevision.positions.map((p) => ({ ...p, lat: p.lat + 0.5 })) };
  const deuxSystemes: EtatFlux = { etat: "ok", systemes: [leah, kyle], rejetes: 0, luLe };
  const rendu = (ile = guadeloupe, flux = actif, positions: Record<string, typeof prevision> = { al112026: prevision }) =>
    render(
      <Accueil iles={[{ ile, alerte: orange }]} compte={false} gestes={null} flux={flux} positions={positions} maintenant={jeudiMidi} langue="fr" />,
    );

  it("à la place du lien, dit quand le système passera au plus près de l'île, puis garde le lien vers la carte", () => {
    rendu();

    const passage = screen.getByRole("region", { name: /^Kyle passera au plus près cette nuit/ });
    expect(passage).toHaveTextContent("Estimation Siklon · Guadeloupe");
    const carte = screen.getByRole("link", { name: "Voir la carte des systèmes actifs" });
    expect(passage.compareDocumentPosition(carte) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("plusieurs systèmes menacent l'île : le plus proche en mots, les autres nommés en une ligne", () => {
    rendu(guadeloupe, deuxSystemes, { al112026: prevision, al122026: previsionLeah });

    expect(screen.getAllByRole("region", { name: /passera au plus près|s'éloigne/ })).toHaveLength(1);
    expect(screen.getByRole("region", { name: /^Kyle passera/ })).toBeInTheDocument();
    expect(screen.getByText("Aussi à moins de 300 km de Pointe-à-Pitre : Leah.")).toBeInTheDocument();
  });

  it("aucun système ne passera dans le rayon de l'île : une phrase, puis le lien vers la carte", () => {
    rendu(martinique);

    expect(screen.queryByRole("region", { name: /passera au plus près/ })).toBeNull();
    expect(
      screen.getByText("Aucun système ne doit passer à moins de 300 km de Fort-de-France d'ici 5 jours (estimation Siklon)."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voir la carte des systèmes actifs" })).toBeInTheDocument();
  });

  it("prévision indisponible : ne dit pas que l'île est hors de portée sans le préciser", () => {
    rendu(guadeloupe, actif, {});

    expect(
      screen.getByText(
        "Aucun système dont la prévision est disponible ne doit passer à moins de 300 km de Pointe-à-Pitre d'ici 5 jours (estimation Siklon).",
      ),
    ).toBeInTheDocument();
  });
});

describe("Accueil en vigilance rouge ou violette : l'écran d'action (US-26)", () => {
  const gestes = (coches: string[] = [], cocher = vi.fn().mockResolvedValue({ ok: true })) => ({ coches, masques: [], cocher });
  const deuxIles = [
    { ile: martinique, alerte: orange },
    { ile: guadeloupe, alerte: rouge },
  ];

  it("met l'île la plus grave en tête, avec sa consigne et le délai de la préfecture en grand, sans isobares", () => {
    render(<Accueil iles={deuxIles} compte gestes={gestes()} flux={actif} positions={{}} maintenant={maintenant} langue="fr" />);

    const [premiere, seconde] = screen.getAllByRole("region", { name: /^(Guadeloupe|Martinique)$/ });
    expect(premiere).toHaveAccessibleName("Guadeloupe");
    expect(premiere).toHaveTextContent("Protégez-vous.");
    expect(within(premiere!).getByText("Menace probable dans 6 à 18 heures. (Préfecture de Guadeloupe)")).toBeInTheDocument();
    expect(premiere!.querySelector("[data-isobares]")).toBeNull();
    expect(seconde).toHaveAccessibleName("Martinique");
  });

  it("propose de cocher les 3 premiers gestes, dans l'état enregistré, puis « Voir les 10 gestes »", async () => {
    const cocher = vi.fn().mockResolvedValue({ ok: true });
    render(<Accueil iles={deuxIles} compte gestes={gestes(["rouge-abri"], cocher)} flux={actif} positions={{}} maintenant={maintenant} langue="fr" />);

    const liste = screen.getByRole("list", { name: "Gestes à faire maintenant" });
    expect(within(liste).getAllByRole("checkbox")).toHaveLength(3);
    expect(within(liste).getByRole("checkbox", { name: "Appliquer les consignes" })).toHaveAccessibleDescription(
      "Rester à l'écoute et appliquer les consignes des autorités.",
    );
    expect(within(liste).getByRole("checkbox", { name: "Rejoindre un abri sûr" })).toBeChecked();
    await userEvent.click(within(liste).getByRole("checkbox", { name: "Attacher ce qui peut s'envoler" }));
    expect(cocher).toHaveBeenCalledWith("rouge-projectiles", true, "fr");

    expect(screen.getByRole("link", { name: "Voir les 10 gestes" })).toHaveAttribute("href", "/fr/iles/guadeloupe/checklist");
    expect(screen.getByText(/^Titres courts proposés par Siklon\./)).toBeInTheDocument();
  });

  it("garde l'ordre : île en action, gestes, autres îles suivies, puis les systèmes", () => {
    const positions = { al112026: lirePositionsPrevues(points, "AT1")! };
    render(<Accueil iles={deuxIles} compte gestes={gestes()} flux={actif} positions={positions} maintenant={maintenant} langue="fr" />);

    const ordre = [
      screen.getByRole("region", { name: "Guadeloupe" }),
      screen.getByRole("link", { name: "Voir les 10 gestes" }),
      screen.getByRole("region", { name: "Martinique" }),
      // Le passage concerne l'île en tête, la Guadeloupe.
      screen.getByRole("region", { name: "Kyle s'éloigne de Pointe-à-Pitre." }),
      screen.getByRole("link", { name: "Voir la carte des systèmes actifs" }),
    ];
    for (const [rang, element] of ordre.slice(1).entries()) {
      expect(ordre[rang]!.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("pour un visiteur : les gestes à lire et l'invitation à se connecter pour les cocher", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: rouge }]} compte={false} gestes={null} flux={actif} positions={{}} maintenant={maintenant} langue="fr" />);

    const liste = screen.getByRole("list", { name: "Gestes à faire maintenant" });
    expect(within(liste).queryByRole("checkbox")).toBeNull();
    expect(within(liste).getByText("Rejoindre un abri sûr")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Connectez-vous pour cocher les éléments et garder votre progression" })).toHaveAttribute(
      "href",
      "/fr/compte/connexion",
    );
  });

  it("en vigilance orange, l'accueil reste celui de l'US-24", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={actif} positions={{}} maintenant={maintenant} langue="fr" />);
    expect(screen.queryByRole("list", { name: "Gestes à faire maintenant" })).toBeNull();
  });

  it("en anglais : titres américains et « See all 10 actions »", () => {
    render(
      <FournisseurLangue langue="en">
        <Accueil iles={[{ ile: guadeloupe, alerte: rouge }]} compte={false} gestes={null} flux={actif} positions={{}} maintenant={maintenant} langue="en" />
      </FournisseurLangue>,
    );
    expect(screen.getByRole("list", { name: "What to do now" })).toHaveTextContent("Follow instructions");
    expect(screen.getByRole("link", { name: "See all 10 actions" })).toHaveAttribute("href", "/en/iles/guadeloupe/checklist");
  });
});

describe("Accueil : ce qui a changé (US-29)", () => {
  const changement = (niveau: string, heure: string, sorte: "debut" | "fin" = "debut"): Changement => ({
    id: `guadeloupe meteo-france ${niveau} ${sorte} ${heure}`,
    ile: "guadeloupe",
    source: "meteo-france",
    sorte,
    niveau,
    systemeId: "al112026",
    heure,
  });
  const changements = [
    changement("orange", "2026-09-10T10:00:00.000Z"),
    changement("jaune", "2026-09-09T22:00:00.000Z"),
    changement("jaune", "2026-09-08T22:00:00.000Z", "fin"),
  ];
  const positions = { al112026: lirePositionsPrevues(points, "AT1")! };
  const jeudiMidi = new Date("2026-09-10T16:00:00.000Z");

  it("sous le passage du système : les 2 derniers changements, avec leur source, puis le lien vers la carte", () => {
    render(
      <Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={actif} positions={positions} changements={changements} maintenant={jeudiMidi} langue="fr" />,
    );

    const fil = screen.getByRole("region", { name: "Ce qui a changé" });
    expect(within(fil).getAllByRole("listitem").map((ligne) => ligne.textContent)).toEqual([
      "Guadeloupe en vigilance orangeMétéo-France · 10 septembre à 06 h 00",
      "Guadeloupe en vigilance jauneMétéo-France · 9 septembre à 18 h 00",
    ]);
    expect(fil).toHaveTextContent("Heures : heure des Antilles françaises.");
    const passage = screen.getByRole("region", { name: /^Kyle passera au plus près/ });
    const carte = screen.getByRole("link", { name: "Voir la carte des systèmes actifs" });
    expect(passage.compareDocumentPosition(fil) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(fil.compareDocumentPosition(carte) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("dans l'écran d'action aussi, sous le passage du système", () => {
    render(
      <Accueil iles={[{ ile: guadeloupe, alerte: rouge }]} compte={false} gestes={null} flux={actif} positions={positions} changements={changements} maintenant={jeudiMidi} langue="fr" />,
    );

    const fil = screen.getByRole("region", { name: "Ce qui a changé" });
    const passage = screen.getByRole("region", { name: /^Kyle passera au plus près/ });
    expect(passage.compareDocumentPosition(fil) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("sans système actif : sous « Rien à signaler »", () => {
    render(
      <Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={calme} positions={{}} changements={changements} maintenant={maintenant} langue="fr" />,
    );

    const calmeTitre = screen.getByRole("heading", { name: "Rien à signaler" });
    const fil = screen.getByRole("region", { name: "Ce qui a changé" });
    expect(calmeTitre.compareDocumentPosition(fil) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("sans changement enregistré, ou historique illisible : pas de section", () => {
    const { rerender } = render(
      <Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={calme} positions={{}} changements={[]} maintenant={maintenant} langue="fr" />,
    );
    expect(screen.queryByRole("region", { name: "Ce qui a changé" })).toBeNull();

    rerender(
      <Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={calme} positions={{}} changements={null} maintenant={maintenant} langue="fr" />,
    );
    expect(screen.queryByRole("region", { name: "Ce qui a changé" })).toBeNull();
  });

  it("en anglais", () => {
    render(
      <FournisseurLangue langue="en">
        <Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={calme} positions={{}} changements={changements} maintenant={maintenant} langue="en" />
      </FournisseurLangue>,
    );

    const fil = screen.getByRole("region", { name: "What changed" });
    expect(within(fil).getAllByRole("listitem")[0]).toHaveTextContent("Guadeloupe: orange vigilanceMétéo-France · 10 September at 6:00 am");
    expect(fil).toHaveTextContent("Times: Atlantic Standard Time, UTC−4.");
  });
});
