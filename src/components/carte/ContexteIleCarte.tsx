"use client";
// US-28 (#201) : île choisie sur la page Carte, partagée par les boutons, la carte et la liste
// des distances. Sans fournisseur (fiche, tests), aucune île : la carte reste celle des systèmes.
import { useSearchParams } from "next/navigation";
import { createContext, type ReactNode, use, useMemo, useState } from "react";
import { type Ile, trouverIle } from "@/lib/iles";

interface IleCarte {
  /** Îles proposées : les îles suivies, ou l'île mémorisée du visiteur. */
  iles: Ile[];
  choisie?: Ile;
  choisir: (slug: string) => void;
}

const ContexteIleCarte = createContext<IleCarte>({ iles: [], choisir: () => {} });

export function FournisseurIleCarte({
  slugs,
  depart,
  children,
}: {
  slugs: string[];
  depart?: string;
  children: ReactNode;
}) {
  const iles = useMemo(() => slugs.map(trouverIle).filter((ile): ile is Ile => ile !== undefined), [slugs]);
  const [slug, setSlug] = useState(depart);
  // Nouvelle adresse sur une page gardée en mémoire (lien d'une autre île, onglet Carte) : l'île
  // qu'elle demande l'emporte sur le dernier choix. Pas de paramètres hors de Next (tests).
  const demandee = useSearchParams()?.get("ile") ?? undefined;
  const [demandeeLue, setDemandeeLue] = useState(demandee);
  if (demandee !== demandeeLue) {
    setDemandeeLue(demandee);
    setSlug(demandee && trouverIle(demandee) ? demandee : depart);
  }
  // L'île de départ peut ne pas être suivie : on vient alors de sa page.
  const choisie = (slug ? trouverIle(slug) : undefined) ?? iles[0];

  const choisir = (nouveau: string) => {
    setSlug(nouveau);
    // L'adresse garde l'île choisie (partage, retour) sans recharger la page.
    const adresse = new URL(window.location.href);
    adresse.searchParams.set("ile", nouveau);
    window.history.replaceState(null, "", adresse.pathname + adresse.search + adresse.hash);
  };

  return <ContexteIleCarte value={{ iles, choisie, choisir }}>{children}</ContexteIleCarte>;
}

export function useIleCarte(): IleCarte {
  return use(ContexteIleCarte);
}
