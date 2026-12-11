import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { SystemeBilan } from "@/lib/saisons/bilan";
import { CarteSaison } from "./CarteSaison";

const systeme = (nom: string, categorie: SystemeBilan["categorie"], decalage: number): SystemeBilan => ({
  id: `AL0${decalage}2026`,
  nom,
  debut: new Date("2026-09-01T00:00:00Z"),
  fin: new Date("2026-09-05T00:00:00Z"),
  ventMaxKt: 50,
  categorie,
  iles: [],
  trace: [
    { lat: 12 + decalage * 3, lon: -30 },
    { lat: 15 + decalage * 3, lon: -50 },
    { lat: 20 + decalage * 3, lon: -70 },
  ],
  pointMax: { lat: 15 + decalage * 3, lon: -50 },
});

const dolly = systeme("DOLLY", 0, 1);
const bertha = systeme("BERTHA", 1, 2);
const isaias = systeme("ISAIAS", 3, 3);

describe("CarteSaison", () => {
  it("est une image décrite pour les lecteurs d'écran", () => {
    render(<CarteSaison langue="fr" annee={2026} systemes={[dolly, bertha, isaias]} />);
    expect(screen.getByRole("img", { name: "Carte des trajectoires de la saison 2026, 3 systèmes nommés" })).toBeInTheDocument();
  });

  it("trace une trajectoire par système, en encre pour une tempête et en rouge pour un ouragan, plus épaisse s'il est majeur", () => {
    const { container } = render(<CarteSaison langue="fr" annee={2026} systemes={[dolly, bertha, isaias]} />);
    const traces = [...container.querySelectorAll("polyline[data-trace]")];
    expect(traces.map((t) => t.getAttribute("data-intensite"))).toEqual(["tempete", "ouragan", "majeur"]);
    expect(traces.map((t) => t.getAttribute("stroke"))).toEqual(["var(--text)", "var(--danger)", "var(--danger)"]);
    expect(traces[0].getAttribute("points")?.trim().split(/\s+/)).toHaveLength(3);
    const epaisseur = (t: Element) => Number(t.getAttribute("stroke-width"));
    expect(epaisseur(traces[2])).toBeGreaterThan(epaisseur(traces[1]));
    expect(epaisseur(traces[1])).toBe(epaisseur(traces[0]));
  });

  it("écrit le nom et la catégorie près de chaque trajectoire, jamais la couleur seule", () => {
    const { container } = render(<CarteSaison langue="fr" annee={2026} systemes={[dolly, bertha, isaias]} />);
    const noms = [...container.querySelectorAll("text[data-nom]")].map((t) => t.textContent);
    expect(noms).toEqual(expect.arrayContaining(["Dolly · tempête", "Bertha · cat. 1", "Isaias · cat. 3"]));
    expect(noms).toHaveLength(3);
  });

  it("légende les trois traits en mots", () => {
    render(<CarteSaison langue="fr" annee={2026} systemes={[dolly, bertha, isaias]} />);
    expect(screen.getByText("Tempête")).toBeInTheDocument();
    expect(screen.getByText("Ouragan")).toBeInTheDocument();
    expect(screen.getByText("Ouragan majeur (catégorie 3 et plus)")).toBeInTheDocument();
  });

  it("omet un nom sans place et renvoie à la liste", () => {
    const meme = (nom: string, i: number) => ({ ...systeme(nom, 0, 1), id: `AL1${i}2026` });
    const systemes = ["ANA", "BILL", "CLAUDETTE", "DANNY", "ELSA"].map(meme);
    const { container } = render(<CarteSaison langue="fr" annee={2026} systemes={systemes} />);
    expect(container.querySelectorAll("text[data-nom]")).toHaveLength(4);
    expect(screen.getByText("1 nom omis faute de place : voir la liste ci-dessous.")).toBeInTheDocument();
  });

  it("place d'abord le nom du système le plus fort", () => {
    const meme = (nom: string, categorie: SystemeBilan["categorie"], i: number) => ({ ...systeme(nom, categorie, 1), id: `AL1${i}2026` });
    const systemes = [meme("ANA", 0, 1), meme("BILL", 0, 2), meme("CLAUDETTE", 0, 3), meme("DANNY", 0, 4), meme("ELSA", 4, 5)];
    const { container } = render(<CarteSaison langue="fr" annee={2026} systemes={systemes} />);
    const noms = [...container.querySelectorAll("text[data-nom]")].map((t) => t.textContent);
    expect(noms).toContain("Elsa · cat. 4");
  });

  it("parle anglais", () => {
    const { container } = render(<CarteSaison langue="en" annee={2026} systemes={[dolly, isaias]} />);
    expect(screen.getByRole("img", { name: "Map of the 2026 season tracks, 2 named systems" })).toBeInTheDocument();
    const noms = [...container.querySelectorAll("text[data-nom]")].map((t) => t.textContent);
    expect(noms).toEqual(expect.arrayContaining(["Dolly · storm", "Isaias · cat. 3"]));
    expect(screen.getByText("Major hurricane (category 3 and above)")).toBeInTheDocument();
  });

  it("ne dessine rien pour une saison sans système nommé", () => {
    const { container } = render(<CarteSaison langue="fr" annee={2026} systemes={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
