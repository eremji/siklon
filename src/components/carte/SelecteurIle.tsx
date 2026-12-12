"use client";
import { useEffect, useRef } from "react";
import { useLangue } from "@/components/langue/ContexteLangue";
import { nomIle } from "@/lib/iles";
import { SYSTEMES } from "@/lib/textes/systemes";
import { useIleCarte } from "./ContexteIleCarte";

// US-28 (#201) : un bouton par île suivie, au-dessus de la carte ; rien pour une seule île.
export function SelecteurIle() {
  const langue = useLangue();
  const { iles, choisie, choisir } = useIleCarte();
  const rangee = useRef<HTMLDivElement>(null);
  // La rangée défile sur un téléphone : le bouton marqué reste visible. La page, elle, ne bouge pas.
  useEffect(() => {
    const bouton = rangee.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (bouton && rangee.current) rangee.current.scrollLeft = Math.max(0, bouton.offsetLeft - 48);
  }, [choisie]);
  if (iles.length < 2) return null;
  return (
    <div ref={rangee} role="group" aria-label={SYSTEMES[langue].carte.choixIle} className="relative flex gap-2 overflow-x-auto pb-1">
      {iles.map((ile) => {
        const marque = ile.slug === choisie?.slug;
        return (
          <button
            key={ile.slug}
            type="button"
            aria-pressed={marque}
            onClick={() => choisir(ile.slug)}
            className={`flex min-h-11 flex-none items-center rounded-full px-4 text-base font-bold ${
              marque ? "bg-foreground text-background" : "border-[1.5px] border-muted"
            }`}
          >
            {nomIle(ile, langue)}
          </button>
        );
      })}
    </div>
  );
}
