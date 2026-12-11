// Drapeaux du choix de langue (US-32, #223). Seule exception aux jetons de DESIGN.md (« En-tête ») :
// un drapeau ne se reconnaît qu'à ses couleurs. Toujours décoratif (aria-hidden), toujours suivi du
// nom de la langue ; liseré --soft pour qu'il se détache du fond, en Veilleuse surtout.
// Dessins simplifiés, sans identifiant (clipPath) : le SVG coupe lui-même ce qui dépasse.
import type { Langue } from "@/lib/langues";

// Couleurs officielles : charte de l'État (2020) et Union Jack.
const FRANCE = { bleu: "#000091", blanc: "#FFFFFF", rouge: "#E1000F" };
const ROYAUME_UNI = { bleu: "#012169", blanc: "#FFFFFF", rouge: "#C8102E" };

/** Drapeau de la langue d'arrivée : France pour le français, Royaume-Uni pour l'anglais. */
export function Drapeau({ langue }: { langue: Langue }) {
  const commun = {
    "aria-hidden": true,
    width: 24,
    height: 16,
    className: "block shrink-0 rounded-[3px] outline-1 outline-soft",
  } as const;
  if (langue === "fr") {
    return (
      <svg {...commun} viewBox="0 0 3 2" data-drapeau="france">
        <rect width="1" height="2" fill={FRANCE.bleu} />
        <rect x="1" width="1" height="2" fill={FRANCE.blanc} />
        <rect x="2" width="1" height="2" fill={FRANCE.rouge} />
      </svg>
    );
  }
  // 60 × 30 recadré en 3:2 (slice) pour avoir la même taille que le drapeau français.
  return (
    <svg {...commun} viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" data-drapeau="royaume-uni">
      <rect width="60" height="30" fill={ROYAUME_UNI.bleu} />
      <path d="M0 0 60 30M60 0 0 30" stroke={ROYAUME_UNI.blanc} strokeWidth="6" />
      <path d="M0 0 60 30M60 0 0 30" stroke={ROYAUME_UNI.rouge} strokeWidth="2" />
      <path d="M30 0v30M0 15h60" stroke={ROYAUME_UNI.blanc} strokeWidth="10" />
      <path d="M30 0v30M0 15h60" stroke={ROYAUME_UNI.rouge} strokeWidth="6" />
    </svg>
  );
}
