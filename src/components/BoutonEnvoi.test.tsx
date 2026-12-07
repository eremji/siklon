import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { FormEvent } from "react";
import { afterEach, expect, test, vi } from "vitest";
import { BoutonEnvoi } from "./BoutonEnvoi";

afterEach(cleanup);

function formulaire(enCours: boolean, onClick = vi.fn()) {
  const envoyer = vi.fn((evenement: FormEvent) => evenement.preventDefault());
  render(
    <form onSubmit={envoyer}>
      <BoutonEnvoi enCours={enCours} onClick={onClick}>
        Enregistrer
      </BoutonEnvoi>
    </form>,
  );
  return { bouton: screen.getByRole("button", { name: "Enregistrer" }), envoyer, onClick };
}

test("hors envoi, le bouton envoie le formulaire", () => {
  const { bouton, envoyer, onClick } = formulaire(false);

  fireEvent.click(bouton);

  expect(bouton.getAttribute("aria-disabled")).toBeNull();
  expect(onClick).toHaveBeenCalledOnce();
  expect(envoyer).toHaveBeenCalledOnce();
});

test("pendant l'envoi, il l'annonce et ignore les appuis, sans quitter le parcours du clavier", () => {
  const { bouton, envoyer, onClick } = formulaire(true);

  fireEvent.click(bouton);

  expect(bouton.getAttribute("aria-disabled")).toBe("true");
  // `disabled` ferait perdre le focus au bouton qui vient d'être activé.
  expect((bouton as HTMLButtonElement).disabled).toBe(false);
  expect(onClick).not.toHaveBeenCalled();
  expect(envoyer).not.toHaveBeenCalled();
});
