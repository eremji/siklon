import type { Metadata } from "next";
import { Suspense } from "react";
import { EtatCompte } from "@/components/compte/EtatCompte";
import { AlerteGoogle } from "@/components/compte/Formulaires";
import { TitreEcran } from "@/components/ecran/TitreEcran";
import { MentionOfficielle } from "@/components/MentionOfficielle";
import { ChoixTheme } from "@/components/theme/ChoixTheme";
import { connexionGoogleActive } from "@/lib/auth/configuration";
import { utilisateurCourant } from "@/lib/auth/serveur";
import { lireIlesSuivies } from "@/lib/db/ilesSuivies";
import { lireAccordEmail } from "@/lib/db/notifications";
import { connexionComptes } from "@/lib/db/pool";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { COMPTE } from "@/lib/textes/compte";
import {
  abonnerAppareil,
  connecterAvecGoogle,
  deconnecter,
  desabonnerAppareil,
  enregistrerAlertesEmail,
  enregistrerIles,
  renvoyerConfirmation,
  supprimerCompte,
} from "./actions";

export async function generateMetadata(): Promise<Metadata> {
  const { titre, description } = COMPTE[await langueDeLaPage()].pages.compte;
  return { title: `${titre} · Siklon`, description };
}

// Lit la session : rendu à la requête, sous la frontière <Suspense> (Cache Components).
async function Contenu() {
  const langue = await langueDeLaPage();
  const utilisateur = await utilisateurCourant();
  const [ilesSuivies, accordEmail] = utilisateur
    ? await Promise.all([lireIlesSuivies(connexionComptes(), utilisateur.id), lireAccordEmail(connexionComptes(), utilisateur.id)])
    : [[], false];
  return (
    <EtatCompte
      utilisateur={utilisateur}
      ilesSuivies={ilesSuivies}
      accordEmail={accordEmail}
      deconnecter={deconnecter}
      supprimer={supprimerCompte}
      enregistrerIles={enregistrerIles}
      renvoyerConfirmation={renvoyerConfirmation}
      abonnerAppareil={abonnerAppareil}
      desabonnerAppareil={desabonnerAppareil}
      enregistrerAlertesEmail={enregistrerAlertesEmail}
      // Lue à la requête (pas de NEXT_PUBLIC_) : la clé peut changer sans reconstruire le site.
      clePubliqueVapid={process.env.VAPID_PUBLIC_KEY || null}
      google={connexionGoogleActive(process.env) ? connecterAvecGoogle : undefined}
      langue={langue}
    />
  );
}

export default async function Page() {
  const langue = await langueDeLaPage();
  const textes = COMPTE[langue].pages.compte;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-8">
      <TitreEcran>{textes.titre}</TitreEcran>
      {/* Retour de Google en échec, par exemple en se reconnectant avant de supprimer son compte. */}
      <Suspense fallback={null}>
        <AlerteGoogle />
      </Suspense>
      <Suspense fallback={<p className="text-base text-muted">{textes.chargement}</p>}>
        <Contenu />
      </Suspense>
      {/* Avec ou sans compte : le choix est conservé sur le téléphone (#196, US-16). */}
      <ChoixTheme langue={langue} />
      <MentionOfficielle />
    </main>
  );
}
