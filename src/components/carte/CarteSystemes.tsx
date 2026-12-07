"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as CarteMapLibre } from "maplibre-gl";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { DELAI_CARTE_INTERACTIVE_S } from "@/lib/constantes";
import { type InfosConnexion, connexionEconome } from "@/lib/carte/connexion";
import { emprise, pointsAMontrer } from "@/lib/carte/emprise";
import { type CouleursCarte, JETONS_CARTE, SOURCE_FOND, styleCarte } from "@/lib/carte/style";
import type { Prevision } from "@/lib/nhc/previsions";
import { type SystemeActif, descriptionSysteme } from "@/lib/nhc/systemes";
import { useLangue } from "@/components/langue/ContexteLangue";
import type { Langue } from "@/lib/langues";
import { SYSTEMES } from "@/lib/textes/systemes";
import { EVENEMENT_THEME } from "@/lib/theme/theme";
import { CarteSimplifiee } from "./CarteSimplifiee";
import { MarqueurSysteme } from "./MarqueurSysteme";

// Textes d'interface de MapLibre, dans la langue de la page.
function textesMapLibre(langue: Langue) {
  const { carte } = SYSTEMES[langue];
  return {
    "Map.Title": carte.titre,
    "AttributionControl.ToggleAttribution": carte.credits,
    "AttributionControl.MapFeedback": carte.signaler,
  };
}

interface Ancre {
  systeme: SystemeActif;
  element: HTMLElement;
}

function lireCouleurs(): CouleursCarte {
  const style = getComputedStyle(document.documentElement);
  return Object.fromEntries(
    Object.entries(JETONS_CARTE).map(([couleur, jeton]) => [couleur, style.getPropertyValue(jeton).trim()]),
  ) as unknown as CouleursCarte;
}

// MapLibre 6 type chaque propriété de peinture ; Object.entries perd ce typage.
type EntreePeinture = [Parameters<CarteMapLibre["setPaintProperty"]>[1], Parameters<CarteMapLibre["setPaintProperty"]>[2]];

// Le thème suit le téléphone ou le choix de l'utilisateur : les couleurs de la carte suivent les jetons.
function repeindre(carte: CarteMapLibre, tuilesChargees: boolean) {
  const { layers } = styleCarte(lireCouleurs(), [], tuilesChargees);
  for (const couche of layers) {
    for (const [propriete, valeur] of Object.entries(couche.paint) as EntreePeinture[]) {
      carte.setPaintProperty(couche.id, propriete, valeur);
    }
  }
}

// Valeur par défaut stable : un nouvel objet relancerait l'effet à chaque rendu.
const AUCUNE_PREVISION: Record<string, Prevision> = {};

// L'économiseur de données se lit une fois : le dessin ne bascule pas en cours de lecture.
const sansAbonnement = () => () => {};
const connexionEconomeDuNavigateur = () =>
  connexionEconome((navigator as Navigator & { connection?: InfosConnexion }).connection);

// Raison d'afficher la carte simplifiée à la place de la carte interactive (US-14).
type Secours = "echec" | "econome";

export function CarteSystemes({
  systemes,
  previsions = AUCUNE_PREVISION,
  delaiMs = DELAI_CARTE_INTERACTIVE_S * 1000,
  terres,
}: {
  systemes: SystemeActif[];
  // Prévisions disponibles, par identifiant de système.
  previsions?: Record<string, Prevision>;
  // Délai laissé à la carte interactive pour se charger avant la carte simplifiée.
  delaiMs?: number;
  // Côtes de la carte simplifiée, calculées sur le serveur (US-23).
  terres?: string;
}) {
  const langue = useLangue();
  const conteneur = useRef<HTMLDivElement>(null);
  const [ancres, setAncres] = useState<Ancre[]>([]);
  const [echec, setEchec] = useState(false);
  const [prete, setPrete] = useState(false);
  const econome = useSyncExternalStore(sansAbonnement, connexionEconomeDuNavigateur, () => false);
  const secours: Secours | null = econome ? "econome" : echec ? "echec" : null;

  useEffect(() => {
    // Carte simplifiée affichée : MapLibre et ses tuiles ne sont pas (ou plus) téléchargés.
    if (secours) return;
    let carte: CarteMapLibre | undefined;
    let annule = false;
    // Le fond passe de la mer à la terre à la première tuile reçue (voir styleCarte).
    let tuilesChargees = false;
    const theme = window.matchMedia?.("(prefers-color-scheme: dark)");
    const surTheme = () => carte && repeindre(carte, tuilesChargees);

    const liste = Object.values(previsions);
    // Une carte encore en chargement après le délai est libérée (voir le nettoyage) au profit du dessin.
    const minuterie = setTimeout(() => setEchec(true), delaiMs);

    // MapLibre n'est chargé que dans le navigateur, après l'affichage de la liste.
    import("maplibre-gl")
      .then(({ Map, Marker, setWorkerUrl }) => {
        if (annule || !conteneur.current) return;
        // MapLibre 6 déduit l'adresse de son worker de import.meta.url, que Turbopack réécrit
        // vers un autre fichier (#53). Un chemin littéral est publié tel quel par Turbopack.
        setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
        carte = new Map({
          container: conteneur.current,
          style: styleCarte(lireCouleurs(), liste),
          bounds: emprise(pointsAMontrer(systemes, liste)),
          // Place pour la pastille et, à droite, pour le nom du système.
          fitBoundsOptions: { padding: { top: 32, bottom: 32, left: 32, right: 96 } },
          attributionControl: { compact: true },
          locale: textesMapLibre(langue),
        });
        carte.once("load", () => {
          if (annule) return;
          clearTimeout(minuterie);
          setPrete(true);
        });
        carte.on("sourcedata", (evenement) => {
          if (tuilesChargees || evenement.sourceId !== SOURCE_FOND || !evenement.tile) return;
          tuilesChargees = true;
          repeindre(carte!, tuilesChargees);
        });
        const nouvelles = systemes.map((systeme) => {
          const element = document.createElement("div");
          // Marqueur non cliquable : MapLibre en ferait un « button » nommé « Map marker ».
          element.setAttribute("role", "group");
          element.setAttribute("aria-label", `${systeme.nom}, ${descriptionSysteme(systeme, langue)}`);
          new Marker({ element }).setLngLat([systeme.longitude, systeme.latitude]).addTo(carte!);
          return { systeme, element };
        });
        setAncres(nouvelles);
        theme?.addEventListener("change", surTheme);
        // Thème choisi par le bouton Auto / Clair / Veilleuse (#196).
        window.addEventListener(EVENEMENT_THEME, surTheme);
      })
      .catch(() => {
        if (!annule) setEchec(true);
      });

    return () => {
      annule = true;
      clearTimeout(minuterie);
      theme?.removeEventListener("change", surTheme);
      window.removeEventListener(EVENEMENT_THEME, surTheme);
      carte?.remove();
    };
  }, [systemes, previsions, langue, delaiMs, secours]);

  return (
    <div role="region" aria-label={SYSTEMES[langue].carte.region} className="relative">
      {secours ? (
        <div className="flex flex-col gap-2">
          <CarteSimplifiee systemes={systemes} previsions={previsions} terres={terres} />
          <p role="status" className="text-base text-muted">
            {SYSTEMES[langue].carte[secours]}
          </p>
        </div>
      ) : (
        <div ref={conteneur} aria-busy={!prete} className="h-72 w-full overflow-hidden rounded-2xl bg-sea" />
      )}
      {!secours &&
        ancres.map(({ systeme, element }) => createPortal(<MarqueurSysteme systeme={systeme} />, element, systeme.id))}
    </div>
  );
}
