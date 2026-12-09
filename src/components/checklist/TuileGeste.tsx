import type { ReactNode } from "react";
import type { ResultatCoche } from "@/app/[langue]/iles/[ile]/checklist/actions";
import { type ElementChecklist, type IdSource, SOURCES } from "@/lib/checklist/contenu";
import { consigneSousTitre, titreGeste } from "@/lib/checklist/titres";
import type { Langue } from "@/lib/langues";
import { CHECKLIST } from "@/lib/textes/checklist";
import { CaseElement } from "./CaseElement";

// Tuile d'un geste (US-26) : le titre court écrit par Siklon, la consigne officielle complète dessous
// (sauf si le titre la répète) et sa source. Cochable pour un utilisateur connecté (même stockage
// qu'avant, par identifiant), en lecture seule pour un visiteur.

/** Titre court du geste et consigne à afficher dessous ; la consigne seule sans titre validé. */
export function texteGeste({ id, texte }: Pick<ElementChecklist, "id" | "texte">, langue: Langue) {
  const titre = titreGeste(id, langue);
  return titre ? { titre, consigne: consigneSousTitre(titre, texte) } : { titre: texte, consigne: null };
}

function auteurs(sources: IdSource[], langue: Langue): string {
  return [...new Set(sources.map((id) => SOURCES[langue][id].auteur))].join(CHECKLIST[langue].liste.separateurAuteurs);
}

export function TuileGeste({ element, langue, idBase, coche, actions }: {
  element: ElementChecklist;
  langue: Langue;
  /** Préfixe des identifiants de la tuile, unique dans la page (et entre pages gardées dans le DOM). */
  idBase: string;
  /** État et action de la case pour un utilisateur connecté ; absent pour un visiteur. */
  coche?: { initiale: boolean; cocher: (element: string, coche: boolean, langue: Langue) => Promise<ResultatCoche> };
  /** Boutons propres à l'écran (masquer, sur la checklist complète). */
  actions?: ReactNode;
}) {
  const { titre, consigne } = texteGeste(element, langue);
  return (
    <li className="flex flex-col gap-1 rounded-2xl bg-surface p-4">
      {coche ? (
        <CaseElement id={element.id} texte={titre} geste={{ idBase, consigne }} cocheInitiale={coche.initiale} cocher={coche.cocher} />
      ) : (
        <>
          <p className="text-lg font-bold">{titre}</p>
          {consigne && <p className="text-base">{consigne}</p>}
        </>
      )}
      <div className="flex items-end justify-between gap-2">
        <p className="text-sm text-muted">
          {CHECKLIST[langue].liste.source}
          {auteurs(element.sources, langue)}
        </p>
        {actions}
      </div>
    </li>
  );
}
