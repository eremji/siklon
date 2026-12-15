import type { ReactNode } from "react";
import { Lien } from "@/components/langue/Lien";

/** Retour vers la page parente, en tête d'écran (prototype G) : chevron en trait puis texte, cible de 44 px. */
export function LienRetour({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Lien
      href={href}
      className="-ml-1 flex min-h-11 items-center gap-1 self-start text-base font-bold text-accent underline underline-offset-4"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="shrink-0"
      >
        <path d="m15 6-6 6 6 6" />
      </svg>
      {children}
    </Lien>
  );
}
