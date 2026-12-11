// Noms des fichiers horaires de Météo-France : H_<département>_[previous-|latest-]<année>-<année>.csv[.gz].
// Le département 971 contient aussi Saint-Martin et Saint-Barthélemy.
const NOM_FICHIER = /^H_(971|972)_(?:previous-|latest-)?(\d{4})-(\d{4})\.csv(?:\.gz)?$/;
const DEPARTEMENTS = ["971", "972"];

export type ResultatFichiers =
  | { ok: true; premiereAnnee: number; derniereAnnee: number }
  | { ok: false; erreurs: string[] };

/**
 * Années couvertes par les deux départements. Un fichier oublié est refusé : le site écrirait à tort
 * « aucune mesure » pour les cyclones de sa période.
 */
export function verifierFichiers(noms: readonly string[]): ResultatFichiers {
  const erreurs = noms.filter((nom) => !NOM_FICHIER.test(nom)).map((nom) => `nom de fichier inattendu : ${nom}`);
  const couvertures: [number, number][] = [];
  for (const departement of DEPARTEMENTS) {
    const periodes = noms
      .flatMap((nom) => {
        const trouve = NOM_FICHIER.exec(nom);
        return trouve?.[1] === departement ? [[Number(trouve[2]), Number(trouve[3])]] : [];
      })
      .sort(([a], [b]) => a - b);
    if (periodes.length === 0) {
      erreurs.push(`aucun fichier pour le département ${departement}`);
      continue;
    }
    periodes.slice(1).forEach(([debut], i) => {
      const finPrecedente = periodes[i][1];
      if (debut !== finPrecedente + 1) {
        erreurs.push(`département ${departement} : la période qui suit ${finPrecedente} commence en ${debut}`);
      }
    });
    couvertures.push([periodes[0][0], periodes[periodes.length - 1][1]]);
  }
  if (erreurs.length > 0) return { ok: false, erreurs };
  return {
    ok: true,
    premiereAnnee: Math.max(...couvertures.map(([debut]) => debut)),
    derniereAnnee: Math.min(...couvertures.map(([, fin]) => fin)),
  };
}
