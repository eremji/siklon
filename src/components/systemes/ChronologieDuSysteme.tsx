import { connection } from "next/server";
import { chronologieParIle } from "@/lib/chronologieAlertes";
import { periodesDuSystemeEnCache } from "@/lib/db/chronologieEnCache";
import type { Langue } from "@/lib/langues";
import { ChronologieAlertes } from "./ChronologieAlertes";

/** Lit l'historique des alertes du système (US-09) ; une base illisible n'empêche jamais la fiche. */
export async function ChronologieDuSysteme({ langue, id }: { langue: Langue; id: string }) {
  await connection();
  const maintenant = new Date();
  const lecture = await periodesDuSystemeEnCache(id).catch(() => null);
  return (
    <ChronologieAlertes
      langue={langue}
      chronologie={lecture && chronologieParIle(lecture.periodes, maintenant)}
      luLe={lecture?.luLe ?? maintenant.toISOString()}
    />
  );
}
