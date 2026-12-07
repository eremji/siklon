import type { Metadata } from "next";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { MentionOfficielle } from "@/components/MentionOfficielle";
import { BilanSaison } from "@/components/saisons/BilanSaison";
import type { Langue } from "@/lib/langues";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { fluxNhc } from "@/lib/nhc/lecture";
import { COOKIE_FIXTURE, fixtureDemandee } from "@/lib/nhc/source";
import { chargerBilans } from "@/lib/saisons/chargement";
import { SAISONS } from "@/lib/textes/saisons";

export async function generateMetadata(): Promise<Metadata> {
  const { titreOnglet, description } = SAISONS[await langueDeLaPage()];
  return { title: titreOnglet, description };
}

// US-18 : bilan de la saison en cours et de la dernière saison terminée, la plus récente d'abord.
export default async function Page() {
  const langue = await langueDeLaPage();
  const textes = SAISONS[langue];
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] leading-tight font-extrabold tracking-[-0.03em]">{textes.titre}</h1>
        <p className="text-base">{textes.intro}</p>
      </div>
      <Suspense fallback={<p className="text-base text-muted">{textes.chargement}</p>}>
        <Bilans langue={langue} />
      </Suspense>
      <MentionOfficielle />
    </main>
  );
}

// Lit les sources à chaque requête, à travers le cache partagé, jamais pendant le build.
async function Bilans({ langue }: { langue: Langue }) {
  await connection();
  const fixture = fixtureDemandee(process.env, (await cookies()).get(COOKIE_FIXTURE)?.value);
  const [{ bilans, versionHurdat2 }, flux] = await Promise.all([chargerBilans(fixture), fluxNhc(fixture)]);
  const actifs = new Set(flux.etat === "ok" ? flux.systemes.map((s) => s.id) : []);
  return bilans.map((affiche) => (
    <BilanSaison key={affiche.saison.annee} langue={langue} affiche={affiche} versionHurdat2={versionHurdat2} actifs={actifs} />
  ));
}
