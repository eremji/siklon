// Stations Météo-France dont les mesures représentent chaque île (US-19) :
// table « Stations de mesure Météo-France » de SPEC.md. Une île absente n'a pas de station.

export interface StationMesure {
  /** Numéro Météo-France du poste, sur 8 chiffres. */
  poste: string;
  nom: string;
}

export const STATIONS_MESURES: Readonly<Record<string, readonly StationMesure[]>> = {
  guadeloupe: [
    { poste: "97101015", nom: "Le Raizet" },
    { poste: "97110002", nom: "La Désirade" },
  ],
  martinique: [
    { poste: "97213004", nom: "Lamentin" },
    { poste: "97230001", nom: "Trinité-Caravel" },
  ],
  "saint-martin": [{ poste: "97127004", nom: "Grand-Case" }],
  "saint-barthelemy": [
    { poste: "97123001", nom: "Saint-Barthélemy Météo" },
    { poste: "97123005", nom: "Aéroport de Saint-Barthélemy" },
  ],
};

export function nomStation(poste: string): string {
  return Object.values(STATIONS_MESURES).flat().find((s) => s.poste === poste)?.nom ?? poste;
}
