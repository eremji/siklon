import type { ReactNode } from "react";

/** Titre d'écran de la refonte G (DESIGN.md, Typographie) : Bricolage 32 px, resserré. */
export const CLASSE_TITRE_ECRAN = "text-[32px] leading-tight font-extrabold tracking-[-0.03em]";

/** Action principale d'un écran simple (lien en pilule `--accent`, 52 px de haut). */
export const CLASSE_ACTION_PRINCIPALE =
  "flex min-h-13 items-center justify-center rounded-full bg-accent px-6 text-base font-bold text-on-accent";

/** Titre d'écran, suivi au besoin d'une phrase d'introduction en texte secondaire. */
export function TitreEcran({ children, intro }: { children: ReactNode; intro?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className={CLASSE_TITRE_ECRAN}>{children}</h1>
      {intro && <p className="text-base text-muted">{intro}</p>}
    </div>
  );
}
