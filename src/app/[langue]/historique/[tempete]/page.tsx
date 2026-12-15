import type { Metadata } from "next";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MentionOfficielle } from "@/components/MentionOfficielle";
import { LienRetour } from "@/components/navigation/LienRetour";
import { BlocCatnat } from "@/components/historique/BlocCatnat";
import { BlocMesures } from "@/components/historique/BlocMesures";
import { CarteTrajectoire } from "@/components/historique/CarteTrajectoire";
import { SourceHurdat2 } from "@/components/historique/SourceHurdat2";
import { TableauTrajectoire } from "@/components/historique/TableauTrajectoire";
import { SourceSaison } from "@/components/saisons/SourceSaison";
import { type PeriodeLocale, periodeLocale } from "@/lib/catnat/rapprochement";
import { ileCatnat } from "@/lib/catnat/referentiel";
import { RADIUS_WATCH_KM } from "@/lib/constantes";
import type { DernierImport, TempeteHistorique } from "@/lib/db/historique";
import { chargerArretes, chargerDernierImport, chargerMesures, chargerTempete } from "@/lib/historique/chargement";
import {
  formaterDate,
  formaterDateHeureUtc,
  formaterDistance,
  formaterVent,
  libelleCategorie,
  nomTempete,
} from "@/lib/historique/formatage";
import { calculerPassage, categorieVent, intervallesDansRayon, ventAuPlusPres } from "@/lib/hurdat2/passages";
import { nomIle, nomVille, trouverIle } from "@/lib/iles";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { STATIONS_MESURES } from "@/lib/mesures/stations";
import { COOKIE_FIXTURE, fixtureDemandee } from "@/lib/nhc/source";
import { chargerSaisonProvisoire } from "@/lib/saisons/chargement";
import { tempeteProvisoire } from "@/lib/saisons/fiche";
import { HISTORIQUE } from "@/lib/textes/historique";
import { SAISONS } from "@/lib/textes/saisons";

export async function generateMetadata(): Promise<Metadata> {
  return { title: HISTORIQUE[await langueDeLaPage()].fiche.titreOnglet };
}

const ID_TEMPETE = /^AL\d{6}$/;

export default async function Page({ params, searchParams }: PageProps<"/[langue]/historique/[tempete]">) {
  const textes = HISTORIQUE[await langueDeLaPage()].fiche;
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-8">
      <Suspense fallback={<p className="text-base text-muted">{textes.chargement}</p>}>
        <Fiche params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Fiche({ params, searchParams }: PageProps<"/[langue]/historique/[tempete]">) {
  const { tempete: id } = await params;
  if (!ID_TEMPETE.test(id)) notFound();
  const { ile: slug } = await searchParams;
  const ile = typeof slug === "string" ? trouverIle(slug) : undefined;
  const langue = await langueDeLaPage();
  const textes = HISTORIQUE[langue].fiche;

  // Lues en même temps que la fiche ; leur panne ne prive pas de la trajectoire.
  const lectureMesures =
    ile && ile.slug in STATIONS_MESURES
      ? chargerMesures(ile.slug, id).catch((erreur: unknown) => {
          console.error("Mesures indisponibles :", erreur instanceof Error ? erreur.message : "erreur inconnue");
          return "indisponible" as const;
        })
      : null;

  let tempete: TempeteHistorique | null;
  let dernierImport: DernierImport | null;
  // Système d'une saison pas encore publiée dans HURDAT2 (US-18) : heure de mise à jour de ses b-decks.
  let provisoire: { misAJourLe: string | null } | null = null;
  const indisponible = (erreur: unknown) => {
    console.error("Fiche historique indisponible :", erreur instanceof Error ? erreur.message : "erreur inconnue");
    return (
      <>
        <p role="alert" className="rounded-2xl bg-surface p-4 text-base">
          {textes.indisponible}
        </p>
        <SourceHurdat2 langue={langue} dernierImport={null} />
      </>
    );
  };
  try {
    [tempete, dernierImport] = await Promise.all([chargerTempete(id), chargerDernierImport()]);
  } catch (erreur) {
    return indisponible(erreur);
  }
  if (!tempete) {
    // Hors du try : le pré-rendu s'arrête ici, et son rejet ne doit pas passer pour une panne.
    await connection();
    const fixture = fixtureDemandee(process.env, (await cookies()).get(COOKIE_FIXTURE)?.value);
    try {
      const trouvee = await tempeteProvisoire(id, dernierImport?.derniereAnnee ?? null, (annee) =>
        chargerSaisonProvisoire(annee, fixture),
      );
      if (trouvee) [tempete, provisoire] = [trouvee.tempete, { misAJourLe: trouvee.misAJourLe }];
    } catch (erreur) {
      return indisponible(erreur);
    }
  }
  if (!tempete || tempete.points.length === 0) notFound();

  const titre = `${nomTempete(tempete.nom, tempete.id, langue)} (${tempete.annee})`;
  const vents = tempete.points.flatMap((p) => (p.ventKt === null ? [] : [p.ventKt]));
  const ventMax = vents.length > 0 ? Math.max(...vents) : null;
  const passage = ile ? calculerPassage(tempete, ile) : null;
  // Arrêtés de catastrophe naturelle (US-20) : jours où le centre était à moins de RADIUS_WATCH_KM de l'île.
  let periodeCatnat: PeriodeLocale | null = null;
  let arretes: Awaited<ReturnType<typeof chargerArretes>> | "indisponible" = null;
  if (ile && ileCatnat(ile)) {
    periodeCatnat = periodeLocale(intervallesDansRayon(tempete, ile, RADIUS_WATCH_KM), ile.fuseau);
    if (periodeCatnat) {
      arretes = await chargerArretes(ile.slug, periodeCatnat).catch((erreur: unknown) => {
        console.error("Arrêtés indisponibles :", erreur instanceof Error ? erreur.message : "erreur inconnue");
        return "indisponible" as const;
      });
    }
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        {ile && <LienRetour href={`/iles/${ile.slug}/historique`}>{textes.historiqueDe(nomIle(ile, langue))}</LienRetour>}
        <h1 className="text-[40px] leading-none font-extrabold tracking-[-0.04em]">{titre}</h1>
        {provisoire && (
          <p className="rounded-2xl bg-surface p-4 text-base">
            <strong>{SAISONS[langue].bilan.provisoire}</strong> · {SAISONS[langue].bilan.explicationProvisoire}
          </p>
        )}
      </div>
      <CarteTrajectoire langue={langue} titre={titre} points={tempete.points} ile={ile} />
      <dl className="flex flex-col divide-y divide-soft border-y border-soft text-base">
        <div className="flex flex-col gap-0.5 py-3">
          <dt className="text-sm text-muted">{textes.intensiteMax}</dt>
          <dd>
            <span className="font-bold">{libelleCategorie(categorieVent(ventMax), langue)}</span>
            {ventMax !== null && <span className="tabular-nums"> · {formaterVent(ventMax, langue)}</span>}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5 py-3">
          <dt className="text-sm text-muted">{textes.periode}</dt>
          <dd className="tabular-nums">
            {textes.duAu(
              formaterDateHeureUtc(tempete.points[0].horodatage, langue),
              formaterDateHeureUtc(tempete.points[tempete.points.length - 1].horodatage, langue),
            )}
          </dd>
        </div>
        {ile && passage && (
          <div className="flex flex-col gap-0.5 py-3">
            <dt className="text-sm text-muted">{textes.pres(nomIle(ile, langue))}</dt>
            <dd>
              {textes.passage(
                formaterDistance(passage.distanceMinKm, langue),
                nomVille(ile, langue),
                formaterDate(passage.horodatage, ile.fuseau, langue),
                libelleCategorie(passage.categorie, langue),
              )}
            </dd>
          </div>
        )}
      </dl>
      {ile && (
        <BlocMesures
          langue={langue}
          ile={ile}
          annee={tempete.annee}
          ventAuPlusPresKt={ventAuPlusPres(tempete, ile, RADIUS_WATCH_KM)}
          mesures={await lectureMesures}
        />
      )}
      {ile && <BlocCatnat langue={langue} ile={ile} periode={periodeCatnat} arretes={arretes} />}
      <details className="flex flex-col gap-2">
        <summary className="flex min-h-11 w-fit cursor-pointer items-center rounded-full border-2 border-accent px-4 text-base font-bold text-accent">
          {textes.voirPoints}
        </summary>
        <TableauTrajectoire langue={langue} points={tempete.points} />
      </details>
      {provisoire ? (
        <>
          <SourceSaison langue={langue} source={{ type: "provisoire", misAJourLe: provisoire.misAJourLe }} />
          <MentionOfficielle className="text-sm text-muted" />
        </>
      ) : (
        <SourceHurdat2 langue={langue} dernierImport={dernierImport} />
      )}
    </>
  );
}
