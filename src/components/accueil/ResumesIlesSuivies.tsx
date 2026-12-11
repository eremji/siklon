import { connection } from "next/server";
import { alerteDeLIle, fixturesDeLaRequete } from "@/lib/accueil/lectures";
import { ilesSuiviesCourantes } from "@/lib/accueil/ilesSuiviesCourantes";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { fluxNhc, positionsNhc } from "@/lib/nhc/lecture";
import { ResumeIle } from "./ResumeIle";

/**
 * US-14 : vigilance et passage au plus près de chaque île suivie, en haut de l'accueil, rendus sur
 * le serveur avant la carte. Rien pour un visiteur sans compte ou sans île suivie.
 */
export async function ResumesIlesSuivies() {
  await connection();
  const iles = await ilesSuiviesCourantes();
  if (iles.length === 0) return null;

  const langue = await langueDeLaPage();
  const fixtures = await fixturesDeLaRequete();
  const flux = await fluxNhc(fixtures.nhc);
  const [positions, vigilances] = await Promise.all([
    positionsNhc(fixtures.nhc, flux.etat === "ok" ? flux.systemes : []),
    Promise.all(iles.map((ile) => alerteDeLIle(ile, fixtures))),
  ]);

  // Heure du serveur à la requête : les moments du passage sont dits par rapport à elle (US-25).
  const maintenant = new Date();
  return (
    <div className="flex flex-col gap-6">
      {iles.map((ile, rang) => (
        <ResumeIle
          key={ile.slug}
          ile={ile}
          vigilance={vigilances[rang]!}
          flux={flux}
          positions={positions}
          maintenant={maintenant}
          langue={langue}
        />
      ))}
    </div>
  );
}
