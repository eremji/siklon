// Issue d'une lecture gardée dans un cache partagé (« use cache: remote »), qu'elle ait réussi ou échoué (#173, #175) :
// une fonction en cache qui rejette n'est pas mémorisée, une issue d'échec l'est. Les appelants voient toujours un rejet.

/** Issue d'une lecture, gardée en cache qu'elle ait réussi ou échoué. */
export type Issue<T> = { ok: true; valeur: T } | { ok: false; nom: string; message: string };

export async function issue<T>(lire: () => Promise<T>): Promise<Issue<T>> {
  try {
    return { ok: true, valeur: await lire() };
  } catch (erreur) {
    // Le message d'une SyntaxError cite le texte reçu : il n'entre pas dans le cache.
    if (erreur instanceof SyntaxError) return { ok: false, nom: "SyntaxError", message: "" };
    return erreur instanceof Error
      ? { ok: false, nom: erreur.name, message: erreur.message }
      : { ok: false, nom: "Error", message: "inconnue" };
  }
}

export function valeurOuRejet<T>(lue: Issue<T>): T {
  if (lue.ok) return lue.valeur;
  const erreur = lue.nom === "SyntaxError" ? new SyntaxError(lue.message) : new Error(lue.message);
  erreur.name = lue.nom;
  throw erreur;
}
