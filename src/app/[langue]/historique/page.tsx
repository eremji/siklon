import type { Metadata } from "next";
import { Lien } from "@/components/langue/Lien";
import { SourceHurdat2 } from "@/components/historique/SourceHurdat2";
import { RADIUS_IMPACT_KM } from "@/lib/constantes";
import { ILES, nomIle } from "@/lib/iles";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { HISTORIQUE } from "@/lib/textes/historique";

export async function generateMetadata(): Promise<Metadata> {
  const { titreOnglet, description } = HISTORIQUE[await langueDeLaPage()].accueil;
  return { title: titreOnglet, description };
}

export default async function Page() {
  const langue = await langueDeLaPage();
  const textes = HISTORIQUE[langue].accueil;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-[32px] leading-tight font-extrabold tracking-[-0.03em]">{textes.titre}</h1>
        <p className="text-base">{textes.intro(RADIUS_IMPACT_KM)}</p>
      </div>
      <ul className="flex flex-col divide-y divide-soft border-y border-soft">
        {ILES.map((ile) => (
          <li key={ile.slug}>
            <Lien
              href={`/iles/${ile.slug}/historique`}
              className="flex min-h-14 items-center justify-between gap-3 text-base font-bold text-accent underline underline-offset-4"
            >
              {nomIle(ile, langue)}
              <Chevron />
            </Lien>
          </li>
        ))}
      </ul>
      <SourceHurdat2 langue={langue} dernierImport={null} />
    </main>
  );
}

function Chevron() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0 text-muted"
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}
