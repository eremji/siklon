// Contenu des emails d'authentification (US-05), dans la langue choisie à l'inscription.
// Texte brut et HTML dans la mise en page G (gabarit.ts) : lisibles dans tous les clients, en clair
// comme en mode sombre, même avec les images bloquées.
import type { Langue } from "../langues";
import { bouton, discret, echapper, pageEmail, paragraphe } from "./gabarit";

export { echapper };

/** Durée de validité des liens envoyés par email, en secondes. */
export const VALIDITE_LIEN = {
  confirmation: 24 * 60 * 60,
  reinitialisation: 60 * 60,
} as const;


export interface ContenuEmail {
  sujet: string;
  texte: string;
  html: string;
}

interface Gabarit {
  sujet: string;
  intro: string;
  bouton: string;
  validite: string;
  fin: string;
}

function rediger(langue: Langue, { sujet, intro, bouton: libelle, validite, fin }: Gabarit, lien: string): ContenuEmail {
  const texte = [intro, "", lien, "", validite, fin, "", "Siklon"].join("\n");
  const html = pageEmail(langue, [paragraphe(intro), bouton(libelle, lien), discret(`${echapper(validite)} ${echapper(fin)}`)]);
  return { sujet: `${sujet} · Siklon`, texte, html };
}

const CONFIRMATION: Record<Langue, Gabarit> = {
  fr: {
    sujet: "Confirmez votre adresse email",
    intro: "Bienvenue sur Siklon. Pour confirmer votre adresse email, ouvrez ce lien :",
    bouton: "Confirmer mon adresse",
    validite: "Ce lien reste valable 24 heures.",
    fin: "Si vous n'avez pas créé de compte Siklon, ignorez cet email.",
  },
  en: {
    sujet: "Confirm your email address",
    intro: "Welcome to Siklon. To confirm your email address, open this link:",
    bouton: "Confirm my address",
    validite: "This link is valid for 24 hours.",
    fin: "If you did not create a Siklon account, ignore this email.",
  },
};

const REINITIALISATION: Record<Langue, Gabarit> = {
  fr: {
    sujet: "Réinitialisez votre mot de passe",
    intro: "Pour choisir un nouveau mot de passe Siklon, ouvrez ce lien :",
    bouton: "Choisir un nouveau mot de passe",
    validite: "Ce lien reste valable 1 heure.",
    fin: "Si vous n'avez rien demandé, ignorez cet email : votre mot de passe ne change pas.",
  },
  en: {
    sujet: "Reset your password",
    intro: "To choose a new Siklon password, open this link:",
    bouton: "Choose a new password",
    validite: "This link is valid for 1 hour.",
    fin: "If you did not ask for this, ignore this email: your password stays the same.",
  },
};

export const emailConfirmation = (langue: Langue, lien: string) => rediger(langue, CONFIRMATION[langue], lien);
export const emailReinitialisation = (langue: Langue, lien: string) => rediger(langue, REINITIALISATION[langue], lien);
