// Téléchargement de ses données personnelles (US-13) : GET /api/compte/export, session obligatoire.
// La route ne reçoit aucun paramètre : seul le compte de la session peut sortir.
import { connection } from "next/server";
import { idUtilisateurCourant } from "@/lib/auth/serveur";
import { exporterDonnees } from "@/lib/db/export";
import { connexionComptes } from "@/lib/db/pool";

const SANS_CACHE = { "cache-control": "private, no-store" };

const refus = () =>
  new Response("Connectez-vous pour télécharger vos données. / Sign in to download your data.", {
    status: 401,
    headers: { ...SANS_CACHE, "content-type": "text/plain; charset=utf-8" },
  });

export async function GET(): Promise<Response> {
  // Jamais prérendue : au build, ni la base ni le secret de l'authentification ne sont requis.
  await connection();
  const utilisateurId = await idUtilisateurCourant();
  if (!utilisateurId) return refus();
  const maintenant = new Date();
  const donnees = await exporterDonnees(connexionComptes(), utilisateurId, maintenant);
  if (!donnees) return refus();
  return new Response(JSON.stringify(donnees, null, 2), {
    headers: {
      ...SANS_CACHE,
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="siklon-mes-donnees-${maintenant.toISOString().slice(0, 10)}.json"`,
      "x-content-type-options": "nosniff",
    },
  });
}
