// Adresse qui ne correspond à aucune page : sans cette route, Next.js servirait sa 404 par défaut,
// hors de la mise en page (ni langue, ni mention officielle). Elle mène à ../not-found.tsx.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { COMMUN } from "@/lib/textes/commun";

// Le titre de l'onglet se déclare ici : Next.js ne lit pas les métadonnées de not-found.tsx
// sous un segment dynamique.
export async function generateMetadata(): Promise<Metadata> {
  return { title: COMMUN[await langueDeLaPage()].introuvable.titreOnglet };
}

export default function AdresseInconnue() {
  notFound();
}
