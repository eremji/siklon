// Page 404 dans la langue de l'adresse : appels à notFound() et adresses inconnues
// (voir [...inconnu]/page.tsx). Elle porte la mention officielle comme toute page (US-12).
import { Lien } from "@/components/langue/Lien";
import { MentionOfficielle } from "@/components/MentionOfficielle";
import { CLASSE_ACTION_PRINCIPALE, CLASSE_TITRE_ECRAN } from "@/components/ecran/TitreEcran";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { COMMUN } from "@/lib/textes/commun";

export default async function NotFound() {
  const textes = COMMUN[await langueDeLaPage()].introuvable;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-2">
        <h1 className={CLASSE_TITRE_ECRAN}>{textes.titre}</h1>
        <p className="text-base">{textes.explication}</p>
      </div>
      <Lien
        href="/carte"
        className={CLASSE_ACTION_PRINCIPALE}
      >
        {textes.retour}
      </Lien>
      <MentionOfficielle />
    </main>
  );
}
