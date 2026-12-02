import { cookies } from "next/headers";
import { connection } from "next/server";
import { ilesSuiviesCourantes } from "@/lib/accueil/ilesSuiviesCourantes";
import type { Ile } from "@/lib/iles";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { alertesNhc, fluxNhc, positionsNhc } from "@/lib/nhc/lecture";
import {
  COOKIE_FIXTURE as COOKIE_FIXTURE_NHC,
  fixtureDemandee as fixtureNhcDemandee,
  type NomFixture,
} from "@/lib/nhc/source";
import { COOKIE_FIXTURE as COOKIE_FIXTURE_VIGILANCE, etatFixture, fixtureDemandee } from "@/lib/vigilance/fixtures";
import { vigilanceAffichee } from "@/lib/vigilance/source";
import { ResumeIle, type VigilanceIle } from "./ResumeIle";

// Mêmes lectures que les pages Alerte et île, par les caches partagés de Météo-France et du NHC.
async function lireVigilance(
  ile: Ile,
  fixtures: { nhc: NomFixture | null; vigilance: ReturnType<typeof fixtureDemandee> },
): Promise<VigilanceIle> {
  if (ile.alerte.source === "nhc") {
    return { source: "nhc", etat: await alertesNhc(fixtures.nhc, { slug: ile.slug, emprise: ile.alerte.emprise }) };
  }
  const etat = fixtures.vigilance ? etatFixture(fixtures.vigilance) : await vigilanceAffichee(ile.alerte.fichier);
  return { source: "meteo-france", etat };
}

/**
 * US-14 : vigilance et délai avant passage de chaque île suivie, en haut de l'accueil, rendus sur
 * le serveur avant la carte. Rien pour un visiteur sans compte ou sans île suivie.
 */
export async function ResumesIlesSuivies() {
  await connection();
  const iles = await ilesSuiviesCourantes();
  if (iles.length === 0) return null;

  const langue = await langueDeLaPage();
  const magasin = await cookies();
  const fixtures = {
    nhc: fixtureNhcDemandee(process.env, magasin.get(COOKIE_FIXTURE_NHC)?.value),
    vigilance: fixtureDemandee(process.env, magasin.get(COOKIE_FIXTURE_VIGILANCE)?.value),
  };
  const flux = await fluxNhc(fixtures.nhc);
  const [positions, vigilances] = await Promise.all([
    positionsNhc(fixtures.nhc, flux.etat === "ok" ? flux.systemes : []),
    Promise.all(iles.map((ile) => lireVigilance(ile, fixtures))),
  ]);

  return (
    <div className="flex flex-col gap-6">
      {iles.map((ile, rang) => (
        <ResumeIle
          key={ile.slug}
          ile={ile}
          vigilance={vigilances[rang]!}
          flux={flux}
          positions={positions}
          langue={langue}
        />
      ))}
    </div>
  );
}
