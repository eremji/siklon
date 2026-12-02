// Network Information API : Chromium seulement ; Safari et Firefox ne la renseignent pas.
export interface InfosConnexion {
  saveData?: boolean;
  effectiveType?: string;
}

const LENTES = new Set(["slow-2g", "2g"]);

/** Vrai si le téléphone demande d'économiser les données ou signale une connexion 2G (US-14). */
export function connexionEconome(connexion: InfosConnexion | undefined): boolean {
  return Boolean(connexion?.saveData) || LENTES.has(connexion?.effectiveType ?? "");
}
