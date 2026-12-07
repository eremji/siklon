"use client";
// Bouton qui lance un envoi (US-15). Pendant l'envoi, il l'annonce (aria-disabled) et ignore les appuis,
// sans passer à `disabled` : le navigateur retirerait alors le focus au bouton qui vient d'être activé.
import type { ComponentProps } from "react";

export function BoutonEnvoi({ enCours, onClick, type = "submit", ...proprietes }: ComponentProps<"button"> & { enCours: boolean }) {
  return (
    <button
      {...proprietes}
      type={type}
      aria-disabled={enCours || undefined}
      // preventDefault bloque aussi l'envoi par Entrée depuis un champ, qui passe par ce bouton.
      onClick={(evenement) => (enCours ? evenement.preventDefault() : onClick?.(evenement))}
    />
  );
}
