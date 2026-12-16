"use client";
// Partage depuis la fiche d'un système actif (US-21) : le message est rédigé au moment du clic,
// pour signaler un avis devenu ancien sur une page restée ouverte. US-27 : une phrase par île suivie.
import { useLangue } from "@/components/langue/ContexteLangue";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { type IlesDuPartage, partageSysteme } from "@/lib/partage/texte";
import { BoutonPartager } from "./BoutonPartager";

export function PartageSysteme({ systeme, nhcAncien, suivies = null, forme }: {
  systeme: SystemeActif;
  nhcAncien: string | null;
  /** Îles suivies et positions prévues : une phrase par île (US-27). */
  suivies?: IlesDuPartage | null;
  forme?: "pilule" | "rond";
}) {
  const langue = useLangue();
  return (
    <BoutonPartager
      chemin={`/systemes/${systeme.id}`}
      contenu={() => partageSysteme(systeme, langue, new Date(), nhcAncien, suivies)}
      forme={forme}
    />
  );
}
