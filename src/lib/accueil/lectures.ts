// Lectures partagées par l'accueil (US-14, US-24) : fixtures demandées par la requête et alerte d'une île,
// par les mêmes caches Météo-France et NHC que les pages Alerte et île.
import { cookies } from "next/headers";
import type { Ile } from "@/lib/iles";
import { alertesNhc } from "@/lib/nhc/lecture";
import { COOKIE_FIXTURE as COOKIE_FIXTURE_NHC, fixtureDemandee as fixtureNhcDemandee, type NomFixture } from "@/lib/nhc/source";
import type { AlerteIle } from "@/lib/partage/ile";
import { COOKIE_FIXTURE as COOKIE_FIXTURE_VIGILANCE, etatFixture, fixtureDemandee } from "@/lib/vigilance/fixtures";
import { vigilanceAffichee } from "@/lib/vigilance/source";

export interface FixturesRequete {
  nhc: NomFixture | null;
  vigilance: ReturnType<typeof fixtureDemandee>;
}

export async function fixturesDeLaRequete(): Promise<FixturesRequete> {
  const magasin = await cookies();
  return {
    nhc: fixtureNhcDemandee(process.env, magasin.get(COOKIE_FIXTURE_NHC)?.value),
    vigilance: fixtureDemandee(process.env, magasin.get(COOKIE_FIXTURE_VIGILANCE)?.value),
  };
}

/** Vigilance Météo-France, ou watches/warnings NHC pour une île qui n'en a pas (US-06b). */
export async function alerteDeLIle(ile: Ile, fixtures: FixturesRequete): Promise<AlerteIle> {
  if (ile.alerte.source === "nhc") {
    return { source: "nhc", etat: await alertesNhc(fixtures.nhc, { slug: ile.slug, emprise: ile.alerte.emprise }) };
  }
  const etat = fixtures.vigilance ? etatFixture(fixtures.vigilance) : await vigilanceAffichee(ile.alerte.fichier);
  return { source: "meteo-france", etat };
}
