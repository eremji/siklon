import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Bricolage_Grotesque } from "next/font/google";
import { notFound } from "next/navigation";
import { langue } from "next/root-params";
import { Suspense } from "react";
import { PropositionHorsPagesAlertes } from "@/components/ecranAccueil/PropositionEcranAccueil";
import { EnTete, EnTeteSansPage } from "@/components/EnTete";
import { FournisseurLangue } from "@/components/langue/ContexteLangue";
import { BarreNavigation, BarreNavigationSansSection } from "@/components/navigation/BarreNavigation";
import { ID_CONTENU, LienEvitement } from "@/components/navigation/LienEvitement";
import { langueDeLaPage } from "@/lib/langueDeLaPage";
import { estLangue, LANGUES } from "@/lib/langues";
import { APPLE_WEB_APP, COULEURS_THEME } from "@/lib/pwa/metadonnees";
import { COMMUN } from "@/lib/textes/commun";
import { SCRIPT_THEME } from "@/lib/theme/theme";
import "./globals.css";

// Polices de la direction G (DESIGN.md, « Typographie ») : téléchargées au build et servies depuis le
// domaine de Siklon. Polices variables : un seul fichier pour toutes les graisses.
const titre = Bricolage_Grotesque({
  variable: "--police-titre",
  subsets: ["latin"],
  // Axe de taille optique : les grands titres se resserrent d'eux-mêmes.
  axes: ["opsz"],
});

// Chiffres tabulaires présents (tabular-nums vérifié) : Atkinson Hyperlegible Mono est inutile.
const texte = Atkinson_Hyperlegible_Next({
  variable: "--police-texte",
  subsets: ["latin"],
  // next/font ne connaît pas les mesures de cette police pour ajuster la police de secours.
  adjustFontFallback: false,
});

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Siklon",
    description: COMMUN[await langueDeLaPage()].description,
    // Application installée sur l'écran d'accueil (US-07b) ; le manifeste est src/app/manifest.ts.
    appleWebApp: APPLE_WEB_APP,
  };
}

export const viewport: Viewport = {
  themeColor: COULEURS_THEME,
};

// Une coquille pré-construite par langue ; toute autre valeur du premier segment donne une 404
// (notFound ci-dessous).
export function generateStaticParams() {
  return LANGUES.map((valeur) => ({ langue: valeur }));
}

export default async function RootLayout({ children }: LayoutProps<"/[langue]">) {
  const valeur = await langue();
  if (!estLangue(valeur)) notFound();
  return (
    // data-theme est posé par SCRIPT_THEME avant l'hydratation : React ne doit pas s'en étonner.
    <html lang={valeur} className={`${titre.variable} ${texte.variable} h-full font-sans antialiased`} suppressHydrationWarning>
      {/* pb-24 : la barre d'onglets ne masque jamais le bas du contenu. */}
      <body className="flex min-h-full flex-col pb-24">
        {/* Thème choisi (Auto / Clair / Veilleuse) posé avant le premier affichage : pas d'éclair. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_THEME }} />
        <LienEvitement langue={valeur} />
        <FournisseurLangue langue={valeur}>
          {/* Confidentialité et langue en haut à droite (US-32) ; après le lien d'évitement, qui le saute. */}
          {/* usePathname suspend sur les pages à paramètre inconnu au build (Cache Components). */}
          <Suspense fallback={<EnTeteSansPage langue={valeur} />}>
            <EnTete langue={valeur} />
          </Suspense>
          {/* Cible du lien d'évitement (US-15) : pas un arrêt de tabulation, donc sans halo. */}
          <div id={ID_CONTENU} tabIndex={-1} className="flex flex-1 flex-col outline-none">
            {children}
          </div>
          {/* Sur iPhone et iPad, proposer d'ajouter Siklon à l'écran d'accueil (US-07c). */}
          <Suspense fallback={null}>
            <PropositionHorsPagesAlertes />
          </Suspense>
        </FournisseurLangue>
        {/* usePathname suspend sur les pages à paramètre inconnu au build (Cache Components). */}
        <Suspense fallback={<BarreNavigationSansSection langue={valeur} />}>
          <BarreNavigation langue={valeur} />
        </Suspense>
      </body>
    </html>
  );
}
