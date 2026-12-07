import { Suspense } from "react";
import { ContenuAccueil } from "@/components/accueil/ContenuAccueil";
import { LogoSiklon } from "@/components/logo/LogoSiklon";
import { MentionOfficielle } from "@/components/MentionOfficielle";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { ACCUEIL } from "@/lib/textes/accueil";

/** US-24 (#197) : l'onglet Accueil, première page de l'app installée (manifeste : start_url « / »). */
export default async function Page() {
  const langue = await langueDeLaPage();
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-8">
      <h1>
        <LogoSiklon />
      </h1>
      <Suspense fallback={<p className="text-base text-muted">{ACCUEIL[langue].chargement}</p>}>
        <ContenuAccueil langue={langue} />
      </Suspense>
      <MentionOfficielle />
    </main>
  );
}
