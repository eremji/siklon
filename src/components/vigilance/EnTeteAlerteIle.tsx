import { TitreEcran } from "@/components/ecran/TitreEcran";
import { Lien } from "@/components/langue/Lien";
import { vigilanceEnCours, alertesNhcEnCours } from "@/lib/ecranAccueil/alerteEnCours";
import { type Ile, nomIle } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { momentEnMots } from "@/lib/menace/enMots";
import { formaterHeureAntilles } from "@/lib/nhc/fraicheur";
import type { Menace } from "@/lib/nhc/menace";
import type { SystemeActif } from "@/lib/nhc/systemes";
import type { AlerteIle } from "@/lib/partage/ile";
import { ALERTE } from "@/lib/textes/alerte";
import { ILES_TEXTES } from "@/lib/textes/iles";
import { infoNiveau } from "@/lib/vigilance/niveaux";
import { COULEURS_NHC, libelles } from "./AlertesNhc";
import { COULEURS_VIGILANCE, EnTeteIle } from "./BandeauVigilance";

// Liens sur la couleur de la vigilance : texte et contour de focus dans la couleur du texte de
// l'en-tête, dont le contraste avec le fond est AA (DESIGN.md).
const LIEN =
  "flex min-h-11 items-center text-base font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

interface Niveau {
  couleur: string;
  libelle: string;
  detail: string | null;
  origine: string | null;
  source: string;
  echec: string | null;
}

// Niveau d'alerte officiel en cours, avec sa source et son heure, ou null sans alerte.
function niveauEnCours(alerte: AlerteIle, langue: Langue): Niveau | null {
  const textes = ALERTE[langue];
  const heure = (iso: string) => formaterHeureAntilles(iso, langue);
  const fuseau = textes.vigilance.fuseau;
  if (alerte.source === "meteo-france") {
    const etat = alerte.etat;
    if (etat.etat !== "ok" || !vigilanceEnCours(etat)) return null;
    const { libelle, consigne } = infoNiveau(etat.niveau, langue);
    // En anglais, le terme d'origine de Météo-France reste écrit (US-10).
    const origine = langue === "fr" ? null : infoNiveau(etat.niveau, "fr");
    return {
      couleur: COULEURS_VIGILANCE[etat.niveau],
      libelle,
      detail: consigne,
      origine: origine && `(${origine.libelle} · ${origine.consigne})`,
      source: textes.vigilance.source(heure(etat.misAJour), fuseau),
      echec: etat.echecLe ? textes.vigilance.echec(heure(etat.misAJour), fuseau) : null,
    };
  }
  const etat = alerte.etat;
  if (etat.etat !== "ok" || !alertesNhcEnCours(etat)) return null;
  const code = etat.alertes[0]!.code;
  const type = libelles(code, langue);
  return {
    couleur: COULEURS_NHC[code],
    libelle: type.titre,
    detail: type.origine,
    origine: null,
    source: textes.nhc.source(heure(etat.luLe), fuseau),
    echec: etat.echecLe ? textes.nhc.echec(heure(etat.luLe), fuseau) : null,
  };
}

/**
 * #191 : titre de la page d'une île. En alerte (vigilance Météo-France jaune ou plus, veille ou
 * avertissement NHC), l'en-tête prend la couleur de la vigilance, donne le niveau, sa source, son
 * heure et le moment du plus proche passage en mots (US-33), et mène à la page d'alerte et à la checklist. Sinon, le titre seul.
 */
export function EnTeteAlerteIle({ ile, alerte, menaces, langue }: {
  ile: Ile;
  alerte: AlerteIle;
  menaces: Menace<SystemeActif>[];
  langue: Langue;
}) {
  const nom = nomIle(ile, langue);
  const niveau = niveauEnCours(alerte, langue);
  if (!niveau) return <TitreEcran>{nom}</TitreEcran>;

  const textes = ILES_TEXTES[langue].ile;
  const [prochaine] = menaces;
  // Même moment en mots que la carte du système : heure du serveur, heure locale de l'île. La
  // phrase disparaît quand l'heure estimée du passage est atteinte.
  const maintenant = new Date();
  const moment =
    prochaine && maintenant.getTime() < Date.parse(prochaine.passage.heure)
      ? momentEnMots(prochaine.passage.heure, maintenant, ile.fuseau, langue)
      : null;
  return (
    <EnTeteIle nomIle={nom} className={niveau.couleur}>
      <p className="text-3xl font-bold">{niveau.libelle}</p>
      {niveau.detail && <p className="text-xl font-bold">{niveau.detail}</p>}
      {niveau.origine && (
        <p lang="fr" className="text-base">
          {niveau.origine}
        </p>
      )}
      {prochaine && moment && (
        <p className="text-base">{textes.passage(prochaine.systeme.nom, moment, prochaine.avis.numero)}</p>
      )}
      {niveau.echec && <p className="text-base font-bold">{niveau.echec}</p>}
      <p className="text-sm">{niveau.source}</p>
      <div className="flex flex-wrap gap-x-6">
        <Lien href={`/alertes?ile=${ile.slug}`} className={LIEN}>
          {textes.voirAlerte}
        </Lien>
        <Lien href={`/iles/${ile.slug}/checklist`} className={LIEN}>
          {textes.checklist}
        </Lien>
      </div>
    </EnTeteIle>
  );
}
