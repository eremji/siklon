"use client";
// Case à cocher d'un élément de la checklist (US-08) : la case change tout de suite, puis l'état
// est enregistré ; en cas d'échec, elle revient en arrière et le message est annoncé. Pour un geste
// (US-26), toute la tuile est cliquable : la case est nommée par le titre court et décrite par la
// consigne officielle.
import { useState, useTransition } from "react";
import type { ResultatCoche } from "@/app/[langue]/iles/[ile]/checklist/actions";
import { useLangue } from "@/components/langue/ContexteLangue";
import type { Langue } from "@/lib/langues";
import { CHECKLIST } from "@/lib/textes/checklist";

export function CaseElement({ id, texte, geste, cocheInitiale, cocher }: {
  id: string;
  /** Texte de l'élément ajouté, ou titre court du geste. */
  texte: string;
  /** Geste de la checklist de base : préfixe d'identifiants unique dans la page et consigne affichée. */
  geste?: { idBase: string; consigne: string | null };
  cocheInitiale: boolean;
  cocher: (element: string, coche: boolean, langue: Langue) => Promise<ResultatCoche>;
}) {
  const [coche, setCoche] = useState(cocheInitiale);
  const [erreur, setErreur] = useState<string | null>(null);
  const [, demarrer] = useTransition();
  const langue = useLangue();

  function basculer(nouvelle: boolean) {
    setCoche(nouvelle);
    setErreur(null);
    demarrer(async () => {
      const resultat = await cocher(id, nouvelle, langue).catch(
        (): ResultatCoche => ({ ok: false, message: CHECKLIST[langue].formulaire.echecReseau }),
      );
      if (!resultat.ok) {
        setCoche(!nouvelle);
        setErreur(resultat.message);
      }
    });
  }

  const idTitre = geste && `${geste.idBase}-titre`;
  const idConsigne = geste?.consigne ? `${geste.idBase}-consigne` : undefined;
  const barre = coche ? "text-muted line-through" : "";
  return (
    <>
      <label className="flex min-h-11 cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={coche}
          onChange={(evenement) => basculer(evenement.target.checked)}
          aria-labelledby={idTitre}
          aria-describedby={idConsigne}
          className="mt-0.5 size-6 shrink-0 cursor-pointer accent-accent"
        />
        {geste ? (
          <span className="flex flex-col gap-1">
            <span id={idTitre} className={`text-lg font-bold ${barre}`}>
              {texte}
            </span>
            {geste.consigne && (
              <span id={idConsigne} className={`text-base ${coche ? "text-muted" : ""}`}>
                {geste.consigne}
              </span>
            )}
          </span>
        ) : (
          <span className={`text-base ${barre}`}>{texte}</span>
        )}
      </label>
      {erreur && (
        <p role="alert" className="text-sm text-danger-text">
          {erreur}
        </p>
      )}
    </>
  );
}
