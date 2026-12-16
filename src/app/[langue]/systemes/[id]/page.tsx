import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Lien } from "@/components/langue/Lien";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChronologieDuSysteme } from "@/components/systemes/ChronologieDuSysteme";
import { FicheSystemeActif } from "@/components/systemes/FicheSystemeActif";
import { PourVosIlesDuSysteme } from "@/components/systemes/PourVosIlesDuSysteme";
import { PartageSysteme } from "@/components/partage/PartageSysteme";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { estIdSysteme } from "@/lib/nhc/identifiant";
import { fluxNhc } from "@/lib/nhc/lecture";
import type { SystemeActif } from "@/lib/nhc/systemes";
import { COOKIE_FIXTURE, fixtureDemandee } from "@/lib/nhc/source";
import { MentionOfficielle } from "@/components/MentionOfficielle";
import { CHRONOLOGIE } from "@/lib/textes/chronologie";
import { SYSTEMES } from "@/lib/textes/systemes";

export async function generateMetadata(): Promise<Metadata> {
  return { title: SYSTEMES[await langueDeLaPage()].fiche.titreOnglet };
}

export default async function Page({ params }: PageProps<"/[langue]/systemes/[id]">) {
  const { fiche } = SYSTEMES[await langueDeLaPage()];
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-8">
      <Lien href="/carte" className="flex min-h-11 items-center self-start text-base text-accent underline underline-offset-4">
        {fiche.retour}
      </Lien>
      <Suspense fallback={<p className="text-base text-muted">{fiche.chargement}</p>}>
        <Fiche params={params} />
      </Suspense>
      <MentionOfficielle />
    </main>
  );
}

// Lit le flux NHC à chaque requête, à travers le cache partagé, jamais pendant le build.
async function Fiche({ params }: Pick<PageProps<"/[langue]/systemes/[id]">, "params">) {
  const { id } = await params;
  if (!estIdSysteme(id)) notFound();
  await connection();
  const fixture = fixtureDemandee(process.env, (await cookies()).get(COOKIE_FIXTURE)?.value);
  const flux = await fluxNhc(fixture);
  const langue = await langueDeLaPage();
  // L'historique des alertes (US-09) se charge à part : la fiche n'attend jamais la base.
  const chronologie = (
    <Suspense fallback={<p className="text-base text-muted">{CHRONOLOGIE[langue].chargement}</p>}>
      <ChronologieDuSysteme langue={langue} id={id} />
    </Suspense>
  );
  // US-27 : « Pour vos îles » lit les îles suivies du compte ; en attendant, le bouton de partage seul.
  const pourVosIles = (systeme: SystemeActif, nhcAncien: string | null) => (
    <Suspense fallback={<PartageSysteme systeme={systeme} nhcAncien={nhcAncien} />}>
      <PourVosIlesDuSysteme langue={langue} systeme={systeme} nhcAncien={nhcAncien} />
    </Suspense>
  );
  return <FicheSystemeActif langue={langue} flux={flux} id={id} chronologie={chronologie} pourVosIles={pourVosIles} />;
}
