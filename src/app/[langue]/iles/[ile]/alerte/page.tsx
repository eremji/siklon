// Ancienne page « alerte » d'une île. Décision du porteur (2026-12-16, #206) : elle est fondue dans
// l'onglet Alertes (US-29), filtré sur l'île. L'adresse reste servie, car les notifications push et les
// e-mails déjà envoyés y mènent, et redirige vers l'onglet dans la même langue.
import { notFound, redirect } from "next/navigation";
import { ILES, trouverIle } from "@/lib/iles";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { chemin } from "@/lib/langues";

export function generateStaticParams() {
  return ILES.map(({ slug }) => ({ ile: slug }));
}

export default async function AncienneAlerte({ params }: PageProps<"/[langue]/iles/[ile]/alerte">) {
  const ile = trouverIle((await params).ile);
  if (!ile) notFound();
  redirect(chemin(await langueDeLaPage(), `/alertes?ile=${ile.slug}`));
}
