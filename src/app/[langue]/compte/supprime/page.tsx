import type { Metadata } from "next";
import { Lien } from "@/components/langue/Lien";
import { MentionOfficielle } from "@/components/MentionOfficielle";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { COMPTE } from "@/lib/textes/compte";
import { CLASSE_ACTION_PRINCIPALE, TitreEcran } from "@/components/ecran/TitreEcran";

export async function generateMetadata(): Promise<Metadata> {
  const { titre, description } = COMPTE[await langueDeLaPage()].pages.supprime;
  return { title: `${titre} · Siklon`, description };
}

export default async function Page() {
  const textes = COMPTE[await langueDeLaPage()].pages.supprime;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
      <TitreEcran>{textes.titre}</TitreEcran>
      <p role="status" className="text-base">
        {textes.efface}
      </p>
      <Lien
        href="/carte"
        className={CLASSE_ACTION_PRINCIPALE}
      >
        {textes.carte}
      </Lien>
      <MentionOfficielle />
    </main>
  );
}
