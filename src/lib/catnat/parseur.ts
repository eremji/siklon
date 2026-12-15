// Lecture du fichier des arrêtés de catastrophe naturelle de la base GASPAR (US-20) : `catnat_gaspar_AAAA-MM-JJ.csv`
// de l'archive gaspar.zip (Géorisques). CSV `;`, UTF-8, une ligne par commune, type d'aléa et période d'un arrêté.
import { estTypeCatnat, ileDeCommune, type TypeCatnat } from "./referentiel";

export interface ArreteCatnat {
  /** Identifiant de l'arrêté (code NOR) ; un arrêté couvre plusieurs communes, types et périodes. */
  idGaspar: string;
  codeCommune: string;
  commune: string;
  ileSlug: string;
  type: TypeCatnat;
  /** Dates civiles AAAA-MM-JJ : période de l'événement reconnu. */
  dateDebut: string;
  dateFin: string;
  dateSignature: string;
  datePublicationJo: string;
}

const COLONNES = [
  "id_gaspar",
  "code_commune",
  "libelle_commune",
  "num_risque_jo",
  "lib_risque_jo",
  "date_debut",
  "date_fin",
  "date_signature_arrete",
  "date_publication_jo",
  "date_modification",
];

const ID_ARRETE = /^[A-Z]{4}\d{7}[A-Z]$/;
// L'export ajoute une heure (01:00 ou 02:00) à des dates civiles : seul le jour compte.
const DATE = /^(\d{4}-\d{2}-\d{2})(?: \d{2}:\d{2}:\d{2})?$/;

/** Arrêtés des communes des Antilles françaises, pour les types retenus. Lève une erreur sur un fichier inattendu. */
export function lireArretesCatnat(texte: string): ArreteCatnat[] {
  const lignes = texte.split(/\r?\n/);
  if (lignes[0] !== COLONNES.join(";")) throw new Error(`En-tête inattendu : ${lignes[0].slice(0, 200)}`);

  const arretes: ArreteCatnat[] = [];
  lignes.slice(1).forEach((brute, i) => {
    if (brute === "") return;
    const champs = brute.split(";");
    const [idGaspar, codeCommune = "", commune, type = ""] = champs;
    const ileSlug = ileDeCommune(codeCommune);
    if (ileSlug === null || !estTypeCatnat(type)) return;

    const erreur = (motif: string) => new Error(`Ligne ${i + 2} : ${motif}.`);
    if (champs.length !== COLONNES.length) throw erreur(`${champs.length} colonnes au lieu de ${COLONNES.length}`);
    if (!ID_ARRETE.test(idGaspar)) throw erreur(`identifiant d'arrêté invalide « ${idGaspar} »`);
    const [dateDebut, dateFin, dateSignature, datePublicationJo] = champs.slice(5, 9).map((valeur, j) => {
      const date = DATE.exec(valeur)?.[1];
      if (!date) throw erreur(`${COLONNES[5 + j]} invalide « ${valeur} »`);
      return date;
    });
    if (dateFin < dateDebut) throw erreur("date de fin avant la date de début");

    arretes.push({ idGaspar, codeCommune, commune, ileSlug, type, dateDebut, dateFin, dateSignature, datePublicationJo });
  });
  return arretes;
}

/** Date du fichier (AAAA-MM-JJ) lue dans son nom `catnat_gaspar_AAAA-MM-JJ.csv`, ou null. */
export function millesimeFichier(chemin: string): string | null {
  return /(?:^|\/)catnat_gaspar_(\d{4}-\d{2}-\d{2})\.csv$/.exec(chemin)?.[1] ?? null;
}
