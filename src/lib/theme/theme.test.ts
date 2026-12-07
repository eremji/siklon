// Thème Auto / Clair / Veilleuse (#196, termine l'US-16 #16) : DESIGN.md, « Thèmes ».
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { JETONS_CLAIR, JETONS_SOMBRE } from "@/lib/pwa/jetons";
import { appliquerTheme, CLE_THEME, choisirTheme, lireChoixTheme, SCRIPT_THEME } from "./theme";

function metasThemeColor() {
  document.head.innerHTML = `
    <meta name="theme-color" media="(prefers-color-scheme: light)" content="${JETONS_CLAIR.bg}">
    <meta name="theme-color" media="(prefers-color-scheme: dark)" content="${JETONS_SOMBRE.bg}">`;
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  metasThemeColor();
});

afterEach(() => {
  document.head.innerHTML = "";
});

const couleurs = () => [...document.querySelectorAll('meta[name="theme-color"]')].map((m) => m.getAttribute("content"));

describe("lireChoixTheme", () => {
  it("vaut Auto sans choix enregistré", () => {
    expect(lireChoixTheme()).toBe("auto");
  });

  it.each(["light", "dark"] as const)("relit le choix %s enregistré", (choix) => {
    localStorage.setItem(CLE_THEME, choix);
    expect(lireChoixTheme()).toBe(choix);
  });

  it("ignore une valeur inconnue", () => {
    localStorage.setItem(CLE_THEME, "violet");
    expect(lireChoixTheme()).toBe("auto");
  });
});

describe("appliquerTheme", () => {
  it("force la Veilleuse : data-theme dark et barre d'état noire", () => {
    appliquerTheme("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(couleurs()).toEqual([JETONS_SOMBRE.bg, JETONS_SOMBRE.bg]);
  });

  it("force le Clair : data-theme light et barre d'état claire", () => {
    appliquerTheme("light");
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(couleurs()).toEqual([JETONS_CLAIR.bg, JETONS_CLAIR.bg]);
  });

  it("Auto rend la main au téléphone", () => {
    appliquerTheme("dark");
    appliquerTheme("auto");
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    expect(couleurs()).toEqual([JETONS_CLAIR.bg, JETONS_SOMBRE.bg]);
  });
});

describe("choisirTheme", () => {
  it("conserve le choix sur le téléphone et l'applique", () => {
    choisirTheme("dark");
    expect(localStorage.getItem(CLE_THEME)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("Auto efface le choix conservé", () => {
    choisirTheme("light");
    choisirTheme("auto");
    expect(localStorage.getItem(CLE_THEME)).toBeNull();
    expect(lireChoixTheme()).toBe("auto");
  });

  it("prévient la page (la carte se repeint)", () => {
    let recu = 0;
    const ecoute = () => recu++;
    window.addEventListener("siklon:theme", ecoute);
    choisirTheme("dark");
    window.removeEventListener("siklon:theme", ecoute);
    expect(recu).toBe(1);
  });
});

describe("SCRIPT_THEME, exécuté avant le premier affichage", () => {
  it("applique le choix conservé", () => {
    localStorage.setItem(CLE_THEME, "dark");
    new Function(SCRIPT_THEME)();
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(couleurs()).toEqual([JETONS_SOMBRE.bg, JETONS_SOMBRE.bg]);
  });

  it("ne touche à rien sans choix conservé", () => {
    new Function(SCRIPT_THEME)();
    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
  });

  it("n'échoue pas si le stockage est refusé", () => {
    const lire = Storage.prototype.getItem;
    Storage.prototype.getItem = () => {
      throw new Error("refusé");
    };
    try {
      expect(() => new Function(SCRIPT_THEME)()).not.toThrow();
    } finally {
      Storage.prototype.getItem = lire;
    }
  });
});
