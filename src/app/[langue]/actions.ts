"use server";
// Server action de l'accueil (US-24, #197) : un visiteur sans compte choisit son île.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_ILE, DUREE_COOKIE_ILE_S, ileDuCookie } from "@/lib/accueil/ileChoisie";
import { chemin, estLangue, LANGUE_PAR_DEFAUT } from "@/lib/langues";

const champ = (donnees: FormData, nom: string) => {
  const valeur = donnees.get(nom);
  return typeof valeur === "string" ? valeur : "";
};

/** Mémorise l'île choisie sur le téléphone (cookie d'un an), puis réaffiche l'accueil. */
export async function choisirIle(donnees: FormData): Promise<void> {
  const ile = ileDuCookie(champ(donnees, "ile"));
  if (ile) {
    (await cookies()).set(COOKIE_ILE, ile.slug, {
      maxAge: DUREE_COOKIE_ILE_S,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
  }
  const langue = champ(donnees, "langueInterface");
  redirect(chemin(estLangue(langue) ? langue : LANGUE_PAR_DEFAUT, "/"));
}
