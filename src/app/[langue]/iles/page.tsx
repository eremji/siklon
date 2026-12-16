import type { Metadata } from "next";
import { Lien } from "@/components/langue/Lien";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import { ILES, nomIle } from "@/lib/iles";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { ILES_TEXTES } from "@/lib/textes/iles";
import { MentionOfficielle } from "@/components/MentionOfficielle";
import { Chevron } from "@/components/ecran/Chevron";
import { CLASSE_TITRE_ECRAN } from "@/components/ecran/TitreEcran";

export async function generateMetadata(): Promise<Metadata> {
  const { titreOnglet, description } = ILES_TEXTES[await langueDeLaPage()].liste;
  return { title: titreOnglet, description };
}

export default async function Page() {
  const langue = await langueDeLaPage();
  const textes = ILES_TEXTES[langue].liste;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-2">
        <h1 className={CLASSE_TITRE_ECRAN}>{textes.titre}</h1>
        <p className="text-base">{textes.intro(RADIUS_WATCH_KM)}</p>
      </div>
      <ul className="flex flex-col divide-y divide-soft border-y border-soft">
        {ILES.map((ile) => (
          <li key={ile.slug}>
            <Lien
              href={`/iles/${ile.slug}`}
              className="flex min-h-14 items-center justify-between gap-3 text-base font-bold text-accent underline underline-offset-4"
            >
              {nomIle(ile, langue)}
              <Chevron />
            </Lien>
          </li>
        ))}
      </ul>
      <MentionOfficielle />
    </main>
  );
}
