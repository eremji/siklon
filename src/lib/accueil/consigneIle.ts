// US-24 (#197) : ce que dit le bloc de l'accueil pour une île, quelle que soit sa source d'alerte.
import { COULEURS_NHC, libelles } from "@/components/vigilance/AlertesNhc";
import { COULEURS_VIGILANCE } from "@/components/vigilance/BandeauVigilance";
import type { Langue } from "@/lib/langues";
import { TYPES_ALERTE } from "@/lib/nhc/alertes";
import { formaterHeureAntilles } from "@/lib/nhc/fraicheur";
import type { AlerteIle } from "@/lib/partage/ile";
import { ACCUEIL } from "@/lib/textes/accueil";
import { ALERTE } from "@/lib/textes/alerte";
import { infoNiveau } from "@/lib/vigilance/niveaux";

export interface ConsigneIle {
  /** Classes de fond et de texte : jetons de vigilance de DESIGN.md, `--header` sans alerte. */
  couleur: string;
  /** Niveau en toutes lettres. */
  niveau: string;
  /** Terme d'origine quand il diffère du niveau affiché, entre parenthèses. */
  origine: string | null;
  /** La consigne en une phrase. */
  consigne: string;
  /** Source et heure du bulletin. */
  source: string;
  /** Échec de la dernière mise à jour : le niveau affiché est le dernier connu. */
  echec: string | null;
  /** Isobares décoratives : absentes en rouge, en violet et sous avertissement NHC (écran d'action). */
  isobares: boolean;
}

const SANS_ALERTE = COULEURS_VIGILANCE.vert;

/** `nom` : nom de l'île dans la langue, pour renvoyer à ses autorités sous avertissement NHC (US-27). */
export function consigneIle(alerte: AlerteIle, langue: Langue, nom?: string): ConsigneIle {
  const textes = ALERTE[langue];
  const { consigne: phrases } = ACCUEIL[langue];
  const fuseau = textes.vigilance.fuseau;
  const heure = (iso: string) => formaterHeureAntilles(iso, langue);

  if (alerte.source === "meteo-france") {
    const etat = alerte.etat;
    if (etat.etat !== "ok") {
      return {
        couleur: SANS_ALERTE,
        niveau: textes.vigilance.indisponible,
        origine: null,
        consigne: phrases.autorites,
        source: textes.vigilance.sourceSansHeure,
        echec: null,
        isobares: true,
      };
    }
    const { libelle, consigne } = infoNiveau(etat.niveau, langue);
    // En anglais, le terme d'origine de Météo-France reste écrit (US-10).
    const origine = langue === "fr" ? null : infoNiveau(etat.niveau, "fr");
    return {
      couleur: COULEURS_VIGILANCE[etat.niveau],
      niveau: libelle,
      origine: origine && `(${origine.libelle} · ${origine.consigne})`,
      consigne: `${consigne}.`,
      source: textes.vigilance.source(heure(etat.misAJour), fuseau),
      echec: etat.echecLe ? textes.vigilance.echec(heure(etat.misAJour), fuseau) : null,
      isobares: etat.niveau !== "rouge" && etat.niveau !== "violet",
    };
  }

  const etat = alerte.etat;
  const source = textes.nhc.source(heure(etat.luLe), fuseau);
  if (etat.etat !== "ok") {
    return { couleur: SANS_ALERTE, niveau: textes.nhc.indisponible, origine: null, consigne: phrases.autorites, source, echec: null, isobares: true };
  }
  const echec = etat.echecLe ? textes.nhc.echec(heure(etat.luLe), fuseau) : null;
  // Les alertes arrivent de la plus grave à la moins grave.
  const [plusGrave] = etat.alertes;
  if (!plusGrave) {
    return { couleur: SANS_ALERTE, niveau: textes.nhc.aucune, origine: null, consigne: phrases.aucuneNhc, source, echec, isobares: true };
  }
  const type = libelles(plusGrave.code, langue);
  const avertissement = TYPES_ALERTE[plusGrave.code].nature === "avertissement";
  return {
    couleur: COULEURS_NHC[plusGrave.code],
    niveau: type.titre,
    origine: type.origine,
    consigne: avertissement ? phrases.avertissement(nom) : phrases.veille,
    source,
    echec,
    isobares: !avertissement,
  };
}
