// Page 404 dans la langue de l'adresse : appels à notFound() et adresses inconnues
// (voir [...inconnu]/page.tsx). Elle porte la mention officielle comme toute page (US-12).
import { Lien } from "@/components/langue/Lien";
import { MentionOfficielle } from "@/components/MentionOfficielle";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { COMMUN } from "@/lib/textes/commun";

export default async function NotFound() {
  const textes = COMMUN[await langueDeLaPage()].introuvable;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-8">
      <h1 className="text-3xl font-bold">{textes.titre}</h1>
      <p className="text-base">{textes.explication}</p>
      <Lien
        href="/carte"
        className="flex min-h-12 items-center justify-center rounded-full bg-accent px-6 text-base font-bold text-on-accent"
      >
        {textes.retour}
      </Lien>
      <MentionOfficielle />
    </main>
  );
}
