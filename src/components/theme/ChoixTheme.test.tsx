import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { CLE_THEME } from "@/lib/theme/theme";
import { ChoixTheme } from "./ChoixTheme";

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
});

function boutons() {
  const groupe = screen.getByRole("group", { name: "Thème" });
  return {
    auto: within(groupe).getByRole("button", { name: "Auto" }),
    clair: within(groupe).getByRole("button", { name: "Clair" }),
    veilleuse: within(groupe).getByRole("button", { name: "Veilleuse" }),
  };
}

describe("ChoixTheme", () => {
  it("propose Auto, Clair et Veilleuse, Auto par défaut", () => {
    render(<ChoixTheme langue="fr" />);
    const { auto, clair, veilleuse } = boutons();
    expect(auto).toHaveAttribute("aria-pressed", "true");
    expect(clair).toHaveAttribute("aria-pressed", "false");
    expect(veilleuse).toHaveAttribute("aria-pressed", "false");
  });

  it("passe en Veilleuse et garde le choix", async () => {
    const utilisateur = userEvent.setup();
    render(<ChoixTheme langue="fr" />);

    await utilisateur.click(boutons().veilleuse);

    expect(boutons().veilleuse).toHaveAttribute("aria-pressed", "true");
    expect(boutons().auto).toHaveAttribute("aria-pressed", "false");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(CLE_THEME)).toBe("dark");
  });

  it("montre le choix conservé à la visite suivante", () => {
    localStorage.setItem(CLE_THEME, "light");
    render(<ChoixTheme langue="fr" />);
    expect(boutons().clair).toHaveAttribute("aria-pressed", "true");
  });

  it("revient au réglage du téléphone avec Auto", async () => {
    const utilisateur = userEvent.setup();
    localStorage.setItem(CLE_THEME, "dark");
    render(<ChoixTheme langue="fr" />);

    await utilisateur.click(boutons().auto);

    expect(document.documentElement.hasAttribute("data-theme")).toBe(false);
    expect(localStorage.getItem(CLE_THEME)).toBeNull();
  });

  it("s'affiche en anglais", () => {
    render(<ChoixTheme langue="en" />);
    const groupe = screen.getByRole("group", { name: "Theme" });
    expect(within(groupe).getAllByRole("button").map((b) => b.textContent)).toEqual(["Auto", "Light", "Night"]);
  });
});
