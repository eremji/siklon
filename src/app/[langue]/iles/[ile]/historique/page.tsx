import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { BilanCatnat } from "@/components/historique/BilanCatnat";
import { FormulaireFiltres } from "@/components/historique/FormulaireFiltres";
import { ListeHistorique } from "@/components/historique/ListeHistorique";
import { SaisonRisque } from "@/components/historique/SaisonRisque";
import { SourceHurdat2 } from "@/components/historique/SourceHurdat2";
import { LienRetour } from "@/components/navigation/LienRetour";
import { debutBilan } from "@/lib/catnat/rapprochement";
import { ileCatnat } from "@/lib/catnat/referentiel";
import { ANNEE_DEBUT_SAISON_RISQUE, RADIUS_IMPACT_KM } from "@/lib/constantes";
import type { DernierImport, EntreeHistorique } from "@/lib/db/historique";
import { chargerBilanCatnat, chargerDernierImport, chargerPassages } from "@/lib/historique/chargement";
import { lireFiltres } from "@/lib/historique/filtres";
import { calculerSaison } from "@/lib/historique/saison";
import { type Ile, ILES, nomIle, nomVille, trouverIle } from "@/lib/iles";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import type { Langue } from "@/lib/langues";
import { HISTORIQUE } from "@/lib/textes/historique";

export function generateStaticParams() {
  return ILES.map((ile) => ({ ile: ile.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[langue]/iles/[ile]/historique">): Promise<Metadata> {
  const langue = await langueDeLaPage();
  const textes = HISTORIQUE[langue].ile;
  const ile = trouverIle((await params).ile);
  return { title: ile ? textes.titreOnglet(nomIle(ile, langue)) : textes.inconnue };
}

// Les données d'URL (params, searchParams) sont lues sous Suspense : la coquille de la route reste
// partagée et prérendue, et la navigation vers une île est instantanée (Partial Prefetching).
export default async function Page({ params, searchParams }: PageProps<"/[langue]/iles/[ile]/historique">) {
  const { accueil, ile } = HISTORIQUE[await langueDeLaPage()];
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
      <LienRetour href="/historique">{ile.toutes}</LienRetour>
      <Suspense
        fallback={
          <>
            <h1 className="text-[32px] leading-tight font-extrabold tracking-[-0.03em]">{accueil.titre}</h1>
            <p className="text-base text-muted">{ile.chargement}</p>
          </>
        }
      >
        <Contenu params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Contenu({ params, searchParams }: PageProps<"/[langue]/iles/[ile]/historique">) {
  const ile = trouverIle((await params).ile);
  if (!ile) notFound();
  const langue = await langueDeLaPage();
  const textes = HISTORIQUE[langue].ile;

  return (
    <>
      <div className="-mt-3 flex flex-col gap-2">
        <h1 className="text-[32px] leading-tight font-extrabold tracking-[-0.03em]">{textes.titre(nomIle(ile, langue))}</h1>
        <p className="text-base">{textes.intro(RADIUS_IMPACT_KM, nomVille(ile, langue))}</p>
      </div>
      <Suspense fallback={null}>
        <BlocSaison ile={ile} langue={langue} />
      </Suspense>
      {ileCatnat(ile) && (
        <Suspense fallback={null}>
          <BlocBilanCatnat ile={ile} langue={langue} />
        </Suspense>
      )}
      <Suspense fallback={<p className="text-base text-muted">{textes.chargement}</p>}>
        <Resultats ile={ile} langue={langue} searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/**
 * Saison à risque (US-17) : toujours depuis ANNEE_DEBUT_SAISON_RISQUE, indépendante des filtres de la liste.
 * Lue à chaque requête, par le cache partagé, jamais pendant le build (qui n'a pas de base).
 */
async function BlocSaison({ ile, langue }: { ile: Ile; langue: Langue }) {
  await connection();
  let entrees: EntreeHistorique[];
  let dernierImport: DernierImport | null;
  try {
    [entrees, dernierImport] = await Promise.all([
      chargerPassages({ ileSlug: ile.slug, anneeMin: ANNEE_DEBUT_SAISON_RISQUE }),
      chargerDernierImport(),
    ]);
  } catch (erreur) {
    // La liste, chargée à côté, affiche déjà le message d'indisponibilité.
    console.error("Saison à risque indisponible :", erreur instanceof Error ? erreur.message : "erreur inconnue");
    return null;
  }
  return (
    <SaisonRisque saison={calculerSaison(entrees, ile.fuseau)} ile={ile} langue={langue} dernierImport={dernierImport} />
  );
}

/** Arrêtés de catastrophe naturelle liés aux cyclones (US-20), sur les PERIODE_BILAN_CATNAT_ANS ans qui précèdent. */
async function BlocBilanCatnat({ ile, langue }: { ile: Ile; langue: Langue }) {
  await connection();
  const depuis = debutBilan(new Date(), ile.fuseau);
  const bilan = await chargerBilanCatnat(ile.slug, depuis).catch((erreur: unknown) => {
    console.error("Bilan des arrêtés indisponible :", erreur instanceof Error ? erreur.message : "erreur inconnue");
    return "indisponible" as const;
  });
  return <BilanCatnat langue={langue} ile={ile} depuis={depuis} bilan={bilan} />;
}

async function Resultats({
  ile,
  langue,
  searchParams,
}: {
  ile: Ile;
  langue: Langue;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const textes = HISTORIQUE[langue].ile;
  const filtres = lireFiltres(await searchParams);
  let entrees: EntreeHistorique[];
  let dernierImport: DernierImport | null;
  try {
    [entrees, dernierImport] = await Promise.all([
      chargerPassages({ ileSlug: ile.slug, ...filtres }),
      chargerDernierImport(),
    ]);
  } catch (erreur) {
    console.error("Historique indisponible :", erreur instanceof Error ? erreur.message : "erreur inconnue");
    return (
      <>
        <p role="alert" className="rounded-2xl bg-surface p-4 text-base">
          {textes.indisponible}
        </p>
        <SourceHurdat2 langue={langue} dernierImport={null} />
      </>
    );
  }

  return (
    <>
      <FormulaireFiltres langue={langue} ile={ile} filtres={filtres} />
      <h2 className="text-[22px] font-bold tracking-[-0.02em] tabular-nums">{textes.nombre(entrees.length)}</h2>
      <ListeHistorique langue={langue} entrees={entrees} ile={ile} />
      <SourceHurdat2 langue={langue} dernierImport={dernierImport} />
    </>
  );
}
