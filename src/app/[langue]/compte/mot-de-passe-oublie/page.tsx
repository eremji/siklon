import type { Metadata } from "next";
import { FormulaireMotDePasseOublie } from "@/components/compte/Formulaires";
import { MentionOfficielle } from "@/components/MentionOfficielle";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { COMPTE } from "@/lib/textes/compte";
import { demanderReinitialisation } from "../actions";
import { TitreEcran } from "@/components/ecran/TitreEcran";
import { LienRetour } from "@/components/navigation/LienRetour";

export async function generateMetadata(): Promise<Metadata> {
  const { titre, description } = COMPTE[await langueDeLaPage()].pages.oubli;
  return { title: `${titre} · Siklon`, description };
}

export default async function Page() {
  const { oubli: textes, retourConnexion } = COMPTE[await langueDeLaPage()].pages;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
      <LienRetour href="/compte/connexion">{retourConnexion}</LienRetour>
<TitreEcran intro={textes.intro}>{textes.titre}</TitreEcran>
      <FormulaireMotDePasseOublie action={demanderReinitialisation} />
      <MentionOfficielle />
    </main>
  );
}
