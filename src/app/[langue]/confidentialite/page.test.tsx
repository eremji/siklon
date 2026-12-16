import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";

const racine = vi.hoisted(() => ({ langue: "fr" }));
vi.mock("next/root-params", () => ({ langue: async () => racine.langue }));

import Page, { generateMetadata } from "./page";

describe("Page de confidentialité", () => {
  it("porte un titre explicite", async () => {
    render(await Page());
    expect(screen.getByRole("heading", { level: 1, name: "Confidentialité" })).toBeInTheDocument();
    expect((await generateMetadata()).title).toBe("Confidentialité · Siklon");
  });

  it("dit que le compte est facultatif et liste les données qu'il contient", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Ce que Siklon collecte" });
    expect(section).toHaveTextContent(/sans compte/i);
    expect(section).toHaveTextContent(/adresse email/i);
    expect(section).toHaveTextContent(/langue/i);
    expect(section).toHaveTextContent(/îles que vous suivez/i);
    expect(section).toHaveTextContent(/jamais en clair/i);
    expect(section).toHaveTextContent(/accord pour les alertes par e-mail/i);
    expect(section).toHaveTextContent(/appareils abonnés aux alertes/i);
    expect(section).toHaveTextContent(/sessions de connexion/i);
    expect(section).toHaveTextContent(/réinitialisation du mot de passe, valable 1 heure/i);
    expect(section).not.toHaveTextContent(/contient seulement/i);
    expect(section).toHaveTextContent(/aucune mesure d'audience/i);
    expect(section).toHaveTextContent("Cette langue change si vous changez de langue en bas de page en étant connecté.");
  });

  it("cite la checklist enregistrée et le journal des alertes envoyées", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Ce que Siklon collecte" });
    expect(section).toHaveTextContent(/checklist de préparation : les éléments cochés ou masqués/i);
    expect(section).toHaveTextContent(/ceux que vous ajoutez, avec le texte que vous écrivez/i);
    expect(section).toHaveTextContent(/journal des alertes/i);
    expect(section).toHaveTextContent(/deux fois la même/i);
  });

  it("dit qu'on peut télécharger ses données, et ce que le fichier ne contient pas", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Ce que Siklon collecte" });
    expect(section).toHaveTextContent(/télécharger ces données dans un fichier JSON/);
    expect(section).toHaveTextContent(/ni votre empreinte de mot de passe, ni vos jetons de session/);
    expect(section).toHaveTextContent(/ni l'adresse et les clés de vos appareils abonnés/);
    expect(within(section).getByRole("link", { name: "page Compte" })).toHaveAttribute("href", "/fr/compte");
  });

  it("explique ce que garde un appareil abonné aux alertes, et qui transmet ces alertes", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Alertes sur un appareil" });
    expect(section).toHaveTextContent(/seulement si vous le demandez/i);
    expect(section).toHaveTextContent(/service de notification de votre navigateur/i);
    expect(section).toHaveTextContent(/chiffrées/i);
    expect(section).toHaveTextContent(/se désabonner/i);
    expect(screen.getByRole("region", { name: "Supprimer vos données" })).toHaveTextContent(/appareils abonnés aux alertes/);
  });

  it("explique les alertes par e-mail : avec votre accord seulement, envoyées par Brevo, accord retirable", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Alertes par e-mail" });
    expect(section).toHaveTextContent(/seulement si vous cochez « Recevoir les alertes par e-mail »/);
    expect(section).toHaveTextContent(/Brevo/);
    expect(section).toHaveTextContent(/décochez/);
  });

  it("annonce le cookie de langue, posé avec ou sans compte et gardé un an", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Cookies" });
    expect(section).toHaveTextContent(/changez de langue avec le lien en bas de page, avec ou sans compte/i);
    expect(section).toHaveTextContent("siklon-langue");
    expect(section).toHaveTextContent(/pendant un an/);
    expect(section).not.toHaveTextContent(/un cookie seulement si vous vous connectez/i);
  });

  it("annonce le cookie de l'île choisie sur l'accueil sans compte, gardé un an (US-24)", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Cookies" });
    expect(section).toHaveTextContent(/Si vous choisissez votre île sur l'accueil sans compte, le cookie siklon-ile la retient pendant un an/);
    const effacement = screen.getByRole("region", { name: "Supprimer vos données" });
    expect(effacement).toHaveTextContent(/cookies de langue et d'île et le mémo gardés sur votre appareil restent/);
  });

  it("annonce le cookie de session, déposé à la connexion, et celui, temporaire, de Google", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Cookies" });
    expect(section).toHaveTextContent(/si vous vous connectez/i);
    expect(section).toHaveTextContent(/7 jours/);
    expect(section).toHaveTextContent(/avec Google/);
    expect(section).toHaveTextContent(/quelques minutes/);
  });

  it("explique le mémo de la proposition d'écran d'accueil, gardé sur l'appareil seulement", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Stockage sur votre appareil" });
    expect(section).toHaveTextContent(/iPhone et iPad, dans Safari/);
    expect(section).toHaveTextContent(/première visite/);
    expect(section).toHaveTextContent(/nombre de refus/);
    expect(section).toHaveTextContent(/jamais envoyé/);
    expect(section).toHaveTextContent(/effaciez les données du site/);
  });

  it("dit ce que Google reçoit et ce que Siklon garde d'une connexion avec Google", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Connexion avec Google" });
    expect(section).toHaveTextContent(/adresse email/);
    expect(section).toHaveTextContent(/ni votre nom, ni votre photo/);
    expect(section).toHaveTextContent(/n'accède à rien d'autre/);
    expect(section).toHaveTextContent(/Google sait que vous utilisez Siklon/);
    expect(within(section).getByRole("link", { name: /Google/ })).toHaveAttribute(
      "href",
      "https://policies.google.com/privacy?hl=fr",
    );
  });

  it("dit où sont gardées les données du compte, et combien de temps", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Où et combien de temps" });
    expect(section).toHaveTextContent("Supabase");
    expect(section).toHaveTextContent(/Paris/);
    expect(section).toHaveTextContent(/journal des alertes est gardé jusqu'à la suppression du compte/);
    expect(within(section).getByRole("link", { name: /Supabase/ })).toHaveAttribute(
      "href",
      "https://supabase.com/privacy",
    );
  });

  it("ne promet pas que le compteur d'adresses IP disparaît dès la fin de son délai", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Où et combien de temps" });
    expect(section).toHaveTextContent(/ce compteur sert pendant 10 minutes au plus/i);
    expect(section).toHaveTextContent(/effacé ensuite, lors d'une autre tentative, donc parfois plus tard/);
    expect(section).not.toHaveTextContent(/effacé au bout de/);
  });

  it("nomme le service qui envoie les emails du compte et ce qu'il reçoit", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Où et combien de temps" });
    expect(section).toHaveTextContent(/Brevo/);
    expect(section).toHaveTextContent(/confirmation de l'adresse/);
    expect(section).toHaveTextContent(/réinitialisation du mot de passe/);
    expect(within(section).getByRole("link", { name: /Brevo/ })).toHaveAttribute(
      "href",
      "https://www.brevo.com/fr/legal/privacypolicy/",
    );
  });

  it("nomme les tiers qui reçoivent l'adresse IP et ce qu'ils voient", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Qui voit votre adresse IP" });
    expect(section).toHaveTextContent("Vercel");
    expect(section).toHaveTextContent("OpenFreeMap");
    expect(section).toHaveTextContent(/zone de la carte/i);
    expect(within(section).getByRole("link", { name: /Vercel/ })).toHaveAttribute(
      "href",
      "https://vercel.com/legal/privacy-policy",
    );
  });

  it("explique comment supprimer son compte et toutes ses données", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Supprimer vos données" });
    expect(section).toHaveTextContent(/immédiatement/i);
    expect(section).toHaveTextContent(/toutes ses données/i);
    expect(section).toHaveTextContent(/îles suivies/i);
    expect(section).toHaveTextContent(/checklist/);
    expect(section).toHaveTextContent(/journal des alertes/);
    expect(section).toHaveTextContent(/y compris chez Brevo, à qui Siklon demande d'effacer/);
    expect(section).toHaveTextContent(/cookies de langue et d'île et le mémo gardés sur votre appareil restent/);
    expect(section).toHaveTextContent(/reconnecter avec Google/);
    expect(within(section).getByRole("link", { name: "page Compte" })).toHaveAttribute("href", "/fr/compte");
  });

  it("précise que les sources de données ne reçoivent rien du visiteur", async () => {
    render(await Page());
    const section = screen.getByRole("region", { name: "Sources de données" });
    for (const source of ["NHC", "NOAA", "Météo-France"]) expect(section).toHaveTextContent(source);
    expect(section).toHaveTextContent(/serveur de Siklon/);
  });

  it("rappelle de suivre les consignes officielles, comme chaque écran (DESIGN.md)", async () => {
    render(await Page());
    expect(
      screen.getByText("Siklon ne remplace pas les consignes officielles. Suivez les autorités locales."),
    ).toBeInTheDocument();
  });

  it("indique sa date de mise à jour", async () => {
    render(await Page());
    expect(screen.getByText(/Mise à jour : 7 décembre 2026/)).toBeInTheDocument();
  });
});

describe("Page de confidentialité en anglais (US-10)", () => {
  afterEach(() => {
    racine.langue = "fr";
  });

  const rendre = async () => {
    racine.langue = "en";
    render(<FournisseurLangue langue="en">{await Page()}</FournisseurLangue>);
  };

  it("porte le titre et la description de l'onglet en anglais", async () => {
    racine.langue = "en";
    expect(await generateMetadata()).toEqual({
      title: "Privacy · Siklon",
      description: "The data Siklon collects, where it is kept, and the third parties that see your IP address.",
    });
  });

  it("donne toutes les sections en anglais", async () => {
    await rendre();
    expect(screen.getByRole("heading", { level: 1, name: "Privacy" })).toBeInTheDocument();
    for (const titre of [
      "What Siklon collects",
      "Alerts on a device",
      "Email alerts",
      "Signing in with Google",
      "Cookies",
      "Storage on your device",
      "Where and for how long",
      "Deleting your data",
      "Who sees your IP address",
      "Data sources",
    ]) {
      expect(screen.getByRole("region", { name: titre })).toBeInTheDocument();
    }
  });

  it("dit en anglais ce que contient le compte, et que sa langue suit la bascule", async () => {
    await rendre();
    const section = screen.getByRole("region", { name: "What Siklon collects" });
    expect(section).toHaveTextContent("Without an account, nothing: all information about cyclones and islands is available");
    expect(section).toHaveTextContent("only its hash (scrypt) is kept");
    expect(section).toHaveTextContent("This language changes if you switch language at the bottom of the page while signed in.");
  });

  it("dit en anglais qu'on peut télécharger ses données", async () => {
    await rendre();
    const section = screen.getByRole("region", { name: "What Siklon collects" });
    expect(section).toHaveTextContent("download this data as a JSON file");
    expect(section).toHaveTextContent("neither your password hash, nor your session tokens");
    expect(within(section).getByRole("link", { name: "Account page" })).toHaveAttribute("href", "/en/compte");
  });

  it("annonce en anglais le cookie de l'île choisie sur l'accueil sans compte", async () => {
    await rendre();
    const cookies = screen.getByRole("region", { name: "Cookies" });
    expect(cookies).toHaveTextContent(/If you choose your island on the home screen without an account, the siklon-ile cookie remembers it for one year/);
    expect(screen.getByRole("main")).toHaveTextContent(/The language and island cookies and the note kept on your device remain/);
  });

  it("dit en anglais la checklist, le journal des alertes, le cookie de langue et le mémo de l'appareil", async () => {
    await rendre();
    const compte = screen.getByRole("region", { name: "What Siklon collects" });
    expect(compte).toHaveTextContent("your preparation checklist: the items ticked or hidden");
    expect(compte).toHaveTextContent("those you add, with the text you write");
    expect(compte).toHaveTextContent("a log of the alerts");
    expect(compte).toHaveTextContent("password reset link, valid for 1 hour");
    expect(compte).not.toHaveTextContent("It only contains");
    const cookies = screen.getByRole("region", { name: "Cookies" });
    expect(cookies).toHaveTextContent("with or without an account");
    expect(cookies).toHaveTextContent("siklon-langue");
    expect(cookies).toHaveTextContent("for one year");
    expect(cookies).not.toHaveTextContent("only sets a cookie if you sign in");
    const appareil = screen.getByRole("region", { name: "Storage on your device" });
    expect(appareil).toHaveTextContent("iPhone and iPad, in Safari");
    expect(appareil).toHaveTextContent("never sent");
    expect(screen.getByRole("region", { name: "Deleting your data" })).toHaveTextContent("checklist");
    expect(screen.getByRole("region", { name: "Deleting your data" })).toHaveTextContent("alert log");
  });

  it("garde les nombres calculés et les liens externes en version anglaise", async () => {
    await rendre();
    expect(screen.getByRole("region", { name: "Cookies" })).toHaveTextContent("for up to 7 days");
    const conservation = screen.getByRole("region", { name: "Where and for how long" });
    expect(conservation).toHaveTextContent("This counter is used for 10 minutes at most");
    expect(within(conservation).getByRole("link", { name: "Brevo" })).toHaveAttribute(
      "href",
      "https://www.brevo.com/legal/privacypolicy/",
    );
    expect(
      within(screen.getByRole("region", { name: "Signing in with Google" })).getByRole("link", { name: "Google's privacy policy" }),
    ).toHaveAttribute("href", "https://policies.google.com/privacy?hl=en");
    const suppression = screen.getByRole("region", { name: "Deleting your data" });
    expect(suppression).toHaveTextContent("within the previous 10 minutes");
    expect(within(suppression).getByRole("link", { name: "Account page" })).toHaveAttribute("href", "/en/compte");
  });

  it("nomme Vercel et OpenFreeMap en anglais, et indique sa date de mise à jour", async () => {
    await rendre();
    const section = screen.getByRole("region", { name: "Who sees your IP address" });
    expect(section).toHaveTextContent("the area of the map you are looking at");
    expect(within(section).getByRole("link", { name: "Vercel's privacy policy" })).toHaveAttribute(
      "href",
      "https://vercel.com/legal/privacy-policy",
    );
    expect(screen.getByText("Last updated: 7 December 2026.")).toBeInTheDocument();
  });
});


describe("Page de confidentialité en G (#206)", () => {
  it("titre d'écran G, sections en 22 px séparées par un filet", async () => {
    render(await Page());
    expect(screen.getByRole("heading", { level: 1 })).toHaveClass("font-extrabold", "text-[32px]");
    const sections = screen.getAllByRole("heading", { level: 2 });
    expect(sections.length).toBeGreaterThan(3);
    for (const titre of sections) {
      expect(titre).toHaveClass("text-[22px]");
      expect(titre.closest("section")).toHaveClass("border-t", "border-soft");
    }
  });
});
