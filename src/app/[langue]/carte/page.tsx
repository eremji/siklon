import { Suspense } from "react";
import { ResumesIlesSuivies } from "@/components/accueil/ResumesIlesSuivies";
import { LogoSiklon } from "@/components/logo/LogoSiklon";
import { SystemesActifs } from "@/components/systemes/SystemesActifs";
import { MentionOfficielle } from "@/components/MentionOfficielle";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { SYSTEMES } from "@/lib/textes/systemes";

export default async function Home({ searchParams }: PageProps<"/[langue]/carte">) {
  const { accueil } = SYSTEMES[await langueDeLaPage()];
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-8">
      <h1>
        <LogoSiklon />
      </h1>
      {/* US-14 : l'essentiel des îles suivies (vigilance, délai) avant la carte ; rien pour un visiteur. */}
      <Suspense fallback={null}>
        <ResumesIlesSuivies />
      </Suspense>
      <section aria-labelledby="titre-systemes" className="flex flex-col gap-3">
        <h2 id="titre-systemes" className="text-xl font-bold">
          {accueil.titre}
        </h2>
        <Suspense fallback={<p className="text-base text-muted">{accueil.chargement}</p>}>
          {/* US-28 : « ?ile= » est lu sous Suspense, la coquille de la page reste prérendue. */}
          <SystemesActifs searchParams={searchParams} />
        </Suspense>
      </section>
      <MentionOfficielle />
    </main>
  );
}
