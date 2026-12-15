// Section « Constantes et référentiels » de SPEC.md : aucune valeur en dur ailleurs.

/** « La tempête est passée sur l'île » (65 milles nautiques, outil Historical Hurricane Tracks de la NOAA). */
export const RADIUS_IMPACT_KM = 120;

/** Rayon de surveillance et d'alerte, mesuré depuis le point de référence de l'île. */
export const RADIUS_WATCH_KM = 300;

/** Rayon terrestre moyen (UGGI), pour les distances orthodromiques. */
export const RAYON_TERRE_KM = 6371.0088;

/** E-mails par jour de l'offre gratuite de Brevo (SPEC.md, choix techniques). */
export const QUOTA_EMAILS_JOUR = 300;

/** Part du quota quotidien jamais prise par les alertes : les e-mails de connexion restent prioritaires. */
export const RESERVE_EMAILS_AUTH = 50;

/** Saison cyclonique officielle de l'Atlantique (NHC), bornes incluses ; mois de 1 à 12 (US-17, US-18). */
export const DEBUT_SAISON = { mois: 6, jour: 1 } as const;
export const FIN_SAISON = { mois: 11, jour: 30 } as const;

/** Première saison comptée par « Saison à risque » (US-17) : début de l'ère satellite, données plus fiables. */
export const ANNEE_DEBUT_SAISON_RISQUE = 1966;

/** Part des passages que la phrase de « Saison à risque » regroupe dans la plus courte suite de mois (US-17). */
export const PART_SAISON_RISQUE = 0.75;

/**
 * Moyennes annuelles 1991-2020 du bassin Atlantique publiées par la NOAA (US-18) : tempêtes nommées,
 * ouragans et ouragans majeurs (catégorie 3 et plus). Source : NOAA, « Climate Prediction Center »,
 * normales 1991-2020 de la saison des ouragans de l'Atlantique.
 */
export const MOYENNE_TEMPETES_NOMMEES = 14;
export const MOYENNE_OURAGANS = 7;
export const MOYENNE_OURAGANS_MAJEURS = 3;

/** Écart maximal entre deux lectures du flux NHC (US-11) ; au-delà, une source sans lecture réussie est signalée au journal. */
export const INTERVALLE_MAX_LECTURE_NHC_MIN = 15;

/** Le fichier de contrôle de la vigilance Météo-France est relu chaque minute (US-11). */
export const INTERVALLE_CONTROLE_VIGILANCE_S = 60;

/**
 * Phénomènes de la vigilance Météo-France aux Antilles (`phenomenon_id` du flux CDPV85, US-30) :
 * descriptif « Vigilance Outre-Mer et Alertes cycloniques », version 5 du 10/04/2025.
 */
export const PHENOMENES_VIGILANCE = { 1: "vent", 2: "pluie-orages", 9: "vagues-submersion", 10: "cyclone" } as const;

/** Âge maximal du journal des lectures (#164) ; au-delà, la vérification planifiée est tenue pour arrêtée. */
export const RETARD_MAX_JOURNAL_MIN = 30;

/**
 * Délai de déclaration d'un sinistre à l'assureur après la publication d'un arrêté de catastrophe naturelle au
 * Journal officiel (US-20), fixé par service-public.gouv.fr, fiche F3076 (vérifiée le 10 avril 2026).
 */
export const DELAI_DECLARATION_CATNAT_JOURS = 30;

/**
 * Durée, en années glissantes jusqu'au jour même, sur laquelle la page historique d'une île compte les arrêtés de
 * catastrophe naturelle liés aux cyclones (US-20), d'après leur date de publication au Journal officiel.
 */
export const PERIODE_BILAN_CATNAT_ANS = 20;

/** Délai laissé à la carte interactive pour se charger ; au-delà, la carte simplifiée la remplace (US-14). */
export const DELAI_CARTE_INTERACTIVE_S = 8;
