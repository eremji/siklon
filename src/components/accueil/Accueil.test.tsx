import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/[langue]/actions", () => ({ choisirIle: vi.fn() }));

import { FournisseurLangue } from "@/components/langue/ContexteLangue";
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
const rouge: AlerteIle = { source: "meteo-france", etat: { etat: "ok", niveau: "rouge", misAJour: luLe } };
const calme: EtatFlux = { etat: "ok", systemes: [], rejetes: 0, luLe };
const kyle = { id: "al112026", nom: "Kyle" } as SystemeActif;
const actif: EtatFlux = { etat: "ok", systemes: [kyle], rejetes: 0, luLe };

describe("Accueil", () => {
  it("sans île, invite à choisir son île", () => {
    render(<Accueil iles={[]} compte={false} gestes={null} flux={calme} maintenant={maintenant} langue="fr" />);
    expect(screen.getByRole("heading", { level: 2, name: "Votre île" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Île" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ma checklist" })).toBeNull();
  });

  it("avec l'île choisie sans compte : le bloc, puis le moyen d'en changer", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={calme} maintenant={maintenant} langue="fr" />);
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
        maintenant={maintenant}
        langue="fr"
      />,
    );
    expect(screen.getByRole("region", { name: "Guadeloupe" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Martinique" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("sans système actif : « Rien à signaler », conseil de saison et checklist de la première île", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={calme} maintenant={maintenant} langue="fr" />);
    expect(screen.getByRole("heading", { name: "Rien à signaler" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ma checklist" })).toHaveAttribute("href", "/fr/iles/guadeloupe/checklist");
  });

  it("avec un système actif : pas de « Rien à signaler », un lien vers la carte", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={actif} maintenant={maintenant} langue="fr" />);
    expect(screen.queryByRole("heading", { name: "Rien à signaler" })).toBeNull();
    expect(screen.getByRole("link", { name: "Voir la carte des systèmes actifs" })).toHaveAttribute("href", "/fr/carte");
  });

  it("flux NHC indisponible : ne dit pas « Rien à signaler »", () => {
    render(
      <Accueil iles={[]} compte={false} gestes={null} flux={{ etat: "indisponible", luLe }} maintenant={maintenant} langue="fr" />,
    );
    expect(screen.queryByRole("heading", { name: "Rien à signaler" })).toBeNull();
  });
});

describe("Accueil en vigilance rouge ou violette : l'écran d'action (US-26)", () => {
  const gestes = (coches: string[] = [], cocher = vi.fn().mockResolvedValue({ ok: true })) => ({ coches, masques: [], cocher });
  const deuxIles = [
    { ile: martinique, alerte: orange },
    { ile: guadeloupe, alerte: rouge },
  ];

  it("met l'île la plus grave en tête, avec sa consigne et le délai de la préfecture en grand, sans isobares", () => {
    render(<Accueil iles={deuxIles} compte gestes={gestes()} flux={actif} maintenant={maintenant} langue="fr" />);

    const [premiere, seconde] = screen.getAllByRole("region", { name: /^(Guadeloupe|Martinique)$/ });
    expect(premiere).toHaveAccessibleName("Guadeloupe");
    expect(premiere).toHaveTextContent("Protégez-vous.");
    expect(within(premiere!).getByText("Menace probable dans 6 à 18 heures. (Préfecture de Guadeloupe)")).toBeInTheDocument();
    expect(premiere!.querySelector("[data-isobares]")).toBeNull();
    expect(seconde).toHaveAccessibleName("Martinique");
  });

  it("propose de cocher les 3 premiers gestes, dans l'état enregistré, puis « Voir les 10 gestes »", async () => {
    const cocher = vi.fn().mockResolvedValue({ ok: true });
    render(<Accueil iles={deuxIles} compte gestes={gestes(["rouge-abri"], cocher)} flux={actif} maintenant={maintenant} langue="fr" />);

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
    render(<Accueil iles={deuxIles} compte gestes={gestes()} flux={actif} maintenant={maintenant} langue="fr" />);

    const ordre = [
      screen.getByRole("region", { name: "Guadeloupe" }),
      screen.getByRole("link", { name: "Voir les 10 gestes" }),
      screen.getByRole("region", { name: "Martinique" }),
      screen.getByRole("link", { name: "Voir la carte des systèmes actifs" }),
    ];
    for (const [rang, element] of ordre.slice(1).entries()) {
      expect(ordre[rang]!.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("pour un visiteur : les gestes à lire et l'invitation à se connecter pour les cocher", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: rouge }]} compte={false} gestes={null} flux={actif} maintenant={maintenant} langue="fr" />);

    const liste = screen.getByRole("list", { name: "Gestes à faire maintenant" });
    expect(within(liste).queryByRole("checkbox")).toBeNull();
    expect(within(liste).getByText("Rejoindre un abri sûr")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Connectez-vous pour cocher les éléments et garder votre progression" })).toHaveAttribute(
      "href",
      "/fr/compte/connexion",
    );
  });

  it("en vigilance orange, l'accueil reste celui de l'US-24", () => {
    render(<Accueil iles={[{ ile: guadeloupe, alerte: orange }]} compte={false} gestes={null} flux={actif} maintenant={maintenant} langue="fr" />);
    expect(screen.queryByRole("list", { name: "Gestes à faire maintenant" })).toBeNull();
  });

  it("en anglais : titres américains et « See all 10 actions »", () => {
    render(
      <FournisseurLangue langue="en">
        <Accueil iles={[{ ile: guadeloupe, alerte: rouge }]} compte={false} gestes={null} flux={actif} maintenant={maintenant} langue="en" />
      </FournisseurLangue>,
    );
    expect(screen.getByRole("list", { name: "What to do now" })).toHaveTextContent("Follow instructions");
    expect(screen.getByRole("link", { name: "See all 10 actions" })).toHaveAttribute("href", "/en/iles/guadeloupe/checklist");
  });
});
