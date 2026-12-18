import type { Metadata } from "next";
import { Suspense } from "react";
import { ContenuAlertes } from "@/components/alertes/ContenuAlertes";
import { TitreEcran } from "@/components/ecran/TitreEcran";
import { MentionOfficielle } from "@/components/MentionOfficielle";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { FIL } from "@/lib/textes/fil";

export async function generateMetadata(): Promise<Metadata> {
  const { titre, description } = FIL[await langueDeLaPage()].onglet;
  return { title: `${titre} · Siklon`, description };
}

/** US-29 (#202), livraison 2 : l'onglet Alertes, le fil complet de ce qui a changé pour les îles. */
export default async function Page({ searchParams }: PageProps<"/[langue]/alertes">) {
  const langue = await langueDeLaPage();
  const { onglet } = FIL[langue];
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-8">
      <TitreEcran intro={onglet.description}>{onglet.titre}</TitreEcran>
      <Suspense fallback={<p className="text-base text-muted">{onglet.chargement}</p>}>
        <ContenuAlertes langue={langue} recherche={searchParams} />
      </Suspense>
      <MentionOfficielle />
    </main>
  );
}
