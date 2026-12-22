// E-mail d'alerte (US-35) : un sujet qui dit le fait, un bandeau à la couleur du niveau avec la consigne en
// grand, les phénomènes en cause, la source et son heure avec son fuseau. Le texte brut et le HTML sont
// rendus d'une même `Vue` : ils portent toujours les mêmes informations.
import { RADIUS_WATCH_KM } from "../constantes";
import {
  type Couleur,
  bandeau,
  bouton,
  discret,
  echapper,
  lien as lienEnLigne,
  lignesNiveaux,
  pageEmail,
  paragraphe,
} from "../emails/gabarit";
import type { ContenuEmail } from "../emails/messages";
import { avecFuseau, heureIle } from "../heureIle";
import { nomAvecArticle, nomIle } from "../iles";
import { type Langue, chemin } from "../langues";
import { formaterDistance, formaterHeurePassage } from "../menace/formatage";
import { TYPES_ALERTE } from "../nhc/alertes";
import { descriptionSysteme } from "../nhc/systemes";
import { estCode } from "../nhc/watches";
import { COMMUN } from "../textes/commun";
import { EMAILS_ALERTE } from "../textes/emailsAlerte";
import { NOTIFICATIONS } from "../textes/notifications";
import { PHENOMENES_TEXTES } from "../textes/phenomenes";
import { pageVigilance } from "../vigilance/fichiers";
import { type Niveau, estNiveau, infoNiveau } from "../vigilance/niveaux";
import { phenomenesEnVigilance } from "../vigilance/ordrePhenomenes";
import type { Evenement, EvenementNiveau, EvenementRayon } from "./evenements";
import { SITE_NHC } from "./textes";

interface Contexte {
  /** Adresse du site, sans barre finale. */
  base: string;
  langue: Langue;
  maintenant: Date;
}

/** Ce que dit l'e-mail, avant sa mise en forme en texte brut et en HTML. */
interface Vue {
  sujet: string;
  apercu: string;
  ile: string;
  couleur: Couleur;
  /** La consigne, en grand. */
  titre: string;
  /** Le niveau, en toutes lettres. */
  niveau: string;
  phrases: string[];
  phenomenes: { nom: string; niveau: string; couleur: Niveau }[];
  /** `detail` : ce qui suit le nom de la source, avec son heure. */
  source: { nom: string; url: string; detail: string };
  bouton: { libelle: string; url: string };
}

const minuscule = (texte: string) => texte.charAt(0).toLowerCase() + texte.slice(1);
const majuscule = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);

function vueVigilance(
  { ile, phenomenes = [], misAJour }: EvenementNiveau,
  fichier: Parameters<typeof pageVigilance>[0],
  precedent: Niveau,
  niveau: Niveau,
  { base, langue, maintenant }: Contexte,
): Vue {
  const textes = EMAILS_ALERTE[langue];
  const nom = nomIle(ile, langue);
  const heure = heureIle(misAJour, ile, langue, maintenant);
  const info = infoNiveau(niveau, langue);
  const origine = infoNiveau(niveau, "fr");
  const avant = minuscule(infoNiveau(precedent, langue).libelle);
  const { noms, couleurs } = PHENOMENES_TEXTES[langue];
  const lignes = phenomenesEnVigilance(phenomenes).map((p) => ({
    nom: noms[p.phenomene],
    niveau: couleurs[p.niveau],
    couleur: p.niveau,
  }));
  const titre = info.alerte ? info.consigne : textes.vigilance.vert;
  const enCause = majuscule(lignes.map((p) => `${minuscule(p.nom)} (${p.niveau})`).join(", "));
  const resume = info.alerte ? enCause || titre : textes.vigilance.retourAuVert;
  return {
    sujet: info.alerte
      ? textes.vigilance.sujet(nom, minuscule(info.libelle), minuscule(info.consigne))
      : textes.vigilance.sujetFin(nom, avant),
    apercu: `${resume}. Météo-France, ${heure}.`,
    ile: nom,
    couleur: niveau,
    titre,
    niveau: textes.vigilance.niveau(origine.libelle, info.alerte ? origine.consigne : EMAILS_ALERTE.fr.vigilance.vert, info.libelle),
    phrases: [textes.vigilance.precedent(avant)],
    phenomenes: info.alerte ? lignes : [],
    source: { nom: "Météo-France", url: pageVigilance(fichier), detail: heure },
    bouton: info.alerte
      ? { libelle: textes.boutons.alerte, url: `${base}${chemin(langue, `/iles/${ile.slug}/alerte`)}` }
      : { libelle: textes.boutons.ile(nomAvecArticle(ile, langue)), url: `${base}${chemin(langue, `/iles/${ile.slug}`)}` },
  };
}

function vueNhc({ ile, precedent, niveau, misAJour }: EvenementNiveau, { base, langue, maintenant }: Contexte): Vue {
  const textes = EMAILS_ALERTE[langue];
  const nom = nomIle(ile, langue);
  const heure = heureIle(misAJour, ile, langue, maintenant);
  const avant = estCode(precedent) ? TYPES_ALERTE[precedent] : null;
  const phrases = [avant ? textes.nhc.precedent(avant.origine, minuscule(avant.libelle)) : textes.nhc.sansPrecedent];
  if (!estCode(niveau)) {
    // Aucun avis ne porte la fin d'une alerte : l'heure est celle de la lecture du flux.
    const detail = textes.nhc.lecture(heure);
    return {
      sujet: avant
        ? textes.nhc.sujetFin(nom, minuscule(avant.libelle), avant.origine, avant.nature === "avertissement")
        : textes.ligne(nom, minuscule(textes.nhc.fin)),
      apercu: `${textes.nhc.aucune}. ${majuscule(detail)}.`,
      ile: nom,
      couleur: "vert",
      titre: textes.nhc.fin,
      niveau: textes.nhc.aucune,
      phrases,
      phenomenes: [],
      source: { nom: "NHC", url: SITE_NHC, detail },
      bouton: { libelle: textes.boutons.ile(nomAvecArticle(ile, langue)), url: `${base}${chemin(langue, `/iles/${ile.slug}`)}` },
    };
  }
  const { libelle, origine, nature } = TYPES_ALERTE[niveau];
  const conditions = textes.nhc.conditions[nature];
  return {
    sujet: textes.nhc.sujet(nom, minuscule(libelle), origine, minuscule(conditions)),
    apercu: `${conditions}. NHC, ${heure}.`,
    ile: nom,
    couleur: niveau,
    titre: conditions,
    niveau: textes.nhc.niveau(libelle, origine),
    phrases,
    phenomenes: [],
    source: { nom: "NHC", url: SITE_NHC, detail: heure },
    bouton: { libelle: textes.boutons.alerte, url: `${base}${chemin(langue, `/iles/${ile.slug}/alerte`)}` },
  };
}

function vueRayon({ ile, systeme, passage, avis }: EvenementRayon, { base, langue, maintenant }: Contexte): Vue {
  const textes = EMAILS_ALERTE[langue];
  const nom = nomIle(ile, langue);
  const description = descriptionSysteme(systeme, langue);
  const auPlusPres = textes.rayon.passage(
    avecFuseau(formaterHeurePassage(passage.heure, ile.fuseau, langue), ile, langue),
    formaterDistance(passage.distanceKm, langue),
  );
  return {
    sujet: textes.rayon.sujet(nom, langue === "fr" ? minuscule(description) : description, systeme.nom, RADIUS_WATCH_KM),
    apercu: auPlusPres,
    ile: nom,
    // Couleur de marque : une estimation Siklon ne prend jamais celle d'un niveau officiel.
    couleur: "vert",
    titre: textes.rayon.titre(systeme.nom, RADIUS_WATCH_KM),
    niveau: textes.rayon.estimation,
    phrases: [NOTIFICATIONS[langue].rayon.conseil, auPlusPres],
    phenomenes: [],
    source: {
      nom: "NHC",
      url: avis.url ?? SITE_NHC,
      detail: textes.rayon.avis(avis.numero, heureIle(avis.emisLe, ile, langue, maintenant)),
    },
    bouton: { libelle: textes.boutons.systeme(systeme.nom), url: `${base}${chemin(langue, `/systemes/${systeme.id}`)}` },
  };
}

function vue(evenement: Evenement, contexte: Contexte): Vue {
  if (evenement.type === "entree-rayon") return vueRayon(evenement, contexte);
  const { ile, precedent, niveau } = evenement;
  return ile.alerte.source === "meteo-france" && estNiveau(precedent) && estNiveau(niveau)
    ? vueVigilance(evenement, ile.alerte.fichier, precedent, niveau, contexte)
    : vueNhc(evenement, contexte);
}

/** E-mail d'une alerte, dans la langue du compte (US-10). */
export function messageEmailAlerte(evenement: Evenement, contexte: Contexte): ContenuEmail {
  const { base, langue } = contexte;
  const textes = EMAILS_ALERTE[langue];
  const { mention } = COMMUN[langue];
  const compte = `${base}${chemin(langue, "/compte")}`;
  const v = vue(evenement, contexte);

  const texte = [
    textes.ligne(v.ile, v.titre),
    v.niveau,
    "",
    ...v.phrases,
    "",
    ...(v.phenomenes.length > 0
      ? [textes.phenomenes, ...v.phenomenes.map((p) => `- ${textes.ligne(p.nom, p.niveau)}`), ""]
      : []),
    textes.ligne(textes.source, `${v.source.nom}, ${v.source.detail} (${v.source.url})`),
    textes.ligne(v.bouton.libelle, v.bouton.url),
    "",
    mention,
    textes.ligne(textes.compte, compte),
  ].join("\n");

  const lignes = v.phenomenes.map((p) => ({ ...p, niveau: majuscule(p.niveau) }));
  const html = pageEmail(
    langue,
    [
      bandeau({ surtitre: v.ile, titre: v.titre, detail: v.niveau, couleur: v.couleur }),
      ...v.phrases.map(paragraphe),
      ...(lignes.length > 0 ? [lignesNiveaux(textes.phenomenes, lignes)] : []),
      discret(
        `${echapper(textes.ligne(textes.source, ""))}${lienEnLigne(v.source.nom, v.source.url)}, ${echapper(v.source.detail)}`,
      ),
      bouton(v.bouton.libelle, v.bouton.url),
      discret(echapper(mention)),
      discret(lienEnLigne(textes.compte, compte)),
    ],
    v.apercu,
  );
  return { sujet: v.sujet, texte, html };
}
