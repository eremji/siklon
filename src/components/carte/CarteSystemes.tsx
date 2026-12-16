"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as CarteMapLibre, Marker as MarqueurMapLibre } from "maplibre-gl";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { DELAI_CARTE_INTERACTIVE_S, RADIUS_WATCH_KM } from "@/lib/constantes";
import { type InfosConnexion, connexionEconome } from "@/lib/carte/connexion";
import { emprise, pointsAMontrer } from "@/lib/carte/emprise";
import {
  type CouleursCarte,
  JETONS_CARTE,
  SOURCE_FOND,
  SOURCE_SURVEILLANCE,
  donneesCercle,
  styleCarte,
} from "@/lib/carte/style";
import { cadrageIle, cercleSurveillance } from "@/lib/carte/surveillance";
import { type Ile, nomIle, nomVille } from "@/lib/iles";
import type { Prevision } from "@/lib/nhc/previsions";
import { type SystemeActif, descriptionSysteme } from "@/lib/nhc/systemes";
import { useLangue } from "@/components/langue/ContexteLangue";
import type { Langue } from "@/lib/langues";
import { SYSTEMES } from "@/lib/textes/systemes";
import { EVENEMENT_THEME } from "@/lib/theme/theme";
import { CarteSimplifiee } from "./CarteSimplifiee";
import { useIleCarte } from "./ContexteIleCarte";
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

// Place pour la pastille et, à droite, pour le nom du système.
const MARGES = { top: 32, bottom: 32, left: 32, right: 96 };

const anneauDe = (ile: Ile | undefined) =>
  ile ? cercleSurveillance(ile.pointReference, RADIUS_WATCH_KM) : [];

// US-28 : anneau épais et nom pour l'île choisie, simple repère pour les autres îles suivies.
function elementIle(ile: Ile, choisie: boolean, langue: Langue): HTMLElement {
  const element = document.createElement("div");
  const nom = nomIle(ile, langue);
  element.setAttribute("role", "group");
  element.setAttribute(
    "aria-label",
    choisie ? SYSTEMES[langue].carte.repereIle(nom, nomVille(ile, langue), RADIUS_WATCH_KM) : nom,
  );
  element.className = `pointer-events-none rounded-full border-accent ${choisie ? "size-5 border-[3px]" : "size-3 border-2"}`;
  if (choisie) {
    const etiquette = document.createElement("span");
    etiquette.className =
      "absolute top-1/2 right-full mr-1.5 -translate-y-1/2 rounded-full bg-surface px-2 py-0.5 text-sm font-bold whitespace-nowrap text-foreground";
    etiquette.textContent = nom;
    element.append(etiquette);
  }
  return element;
}

// Carte créée, avec le constructeur de marqueurs de la même bibliothèque chargée à la demande.
interface CarteOuverte {
  carte: CarteMapLibre;
  Marker: typeof MarqueurMapLibre;
  /** Île sur laquelle la carte s'est ouverte : rien à recadrer tant qu'elle reste choisie. */
  ile: Ile | undefined;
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
  terresParIle,
  surFiche = false,
}: {
  systemes: SystemeActif[];
  // Prévisions disponibles, par identifiant de système.
  previsions?: Record<string, Prevision>;
  // Délai laissé à la carte interactive pour se charger avant la carte simplifiée.
  delaiMs?: number;
  // Côtes de la carte simplifiée, calculées sur le serveur (US-23).
  terres?: string;
  // Les mêmes côtes dans le cadre de chaque île à choisir (US-28).
  terresParIle?: Record<string, string>;
  // Fiche d'un système (#206) : carte plus basse, nommée d'après lui, sans liste des systèmes dessous.
  surFiche?: boolean;
}) {
  const langue = useLangue();
  const { iles, choisie } = useIleCarte();
  const conteneur = useRef<HTMLDivElement>(null);
  const [ancres, setAncres] = useState<Ancre[]>([]);
  const [ouverte, setOuverte] = useState<CarteOuverte | null>(null);
  const [echec, setEchec] = useState(false);
  const [prete, setPrete] = useState(false);
  const econome = useSyncExternalStore(sansAbonnement, connexionEconomeDuNavigateur, () => false);
  const secours: Secours | null = econome ? "econome" : echec ? "echec" : null;

  // Lue à la création seulement : changer d'île déplace la carte (plus bas), sans la recréer.
  const vueDeDepart = useEffectEvent(() => ({
    ile: choisie,
    bounds: choisie ? cadrageIle(choisie, systemes, previsions) : emprise(pointsAMontrer(systemes, Object.values(previsions))),
  }));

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
        const { ile, bounds } = vueDeDepart();
        carte = new Map({
          container: conteneur.current,
          style: styleCarte(lireCouleurs(), liste, false, anneauDe(ile)),
          bounds,
          fitBoundsOptions: { padding: MARGES },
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
        setOuverte({ carte, Marker, ile });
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

  // US-28 : repères des îles suivies et de l'île choisie.
  useEffect(() => {
    if (!ouverte || secours) return;
    const aMontrer = choisie && !iles.includes(choisie) ? [...iles, choisie] : iles;
    const marqueurs = aMontrer.map((ile) =>
      new ouverte.Marker({ element: elementIle(ile, ile === choisie, langue) })
        .setLngLat([ile.pointReference.lon, ile.pointReference.lat])
        .addTo(ouverte.carte),
    );
    return () => marqueurs.forEach((marqueur) => marqueur.remove());
  }, [ouverte, iles, choisie, langue, secours]);

  // US-28 : le cercle et le cadre suivent l'île choisie, une fois la carte chargée.
  const ileMontree = useRef<{ carte: CarteMapLibre; ile: Ile | undefined } | null>(null);
  useEffect(() => {
    if (!ouverte || !prete || secours || !choisie) return;
    const { carte } = ouverte;
    const montree = ileMontree.current?.carte === carte ? ileMontree.current.ile : ouverte.ile;
    ileMontree.current = { carte, ile: choisie };
    if (montree === choisie) return;
    carte.getSource<GeoJSONSource>(SOURCE_SURVEILLANCE)?.setData(donneesCercle(anneauDe(choisie)));
    carte.fitBounds(cadrageIle(choisie, systemes, previsions), { padding: MARGES });
  }, [ouverte, prete, choisie, systemes, previsions, secours]);

  return (
    <div
      role="region"
      aria-label={surFiche && systemes[0] ? SYSTEMES[langue].carte.regionSysteme(systemes[0].nom) : SYSTEMES[langue].carte.region}
      className="relative"
    >
      {secours ? (
        <div className="flex flex-col gap-2">
          <CarteSimplifiee systemes={systemes} previsions={previsions} terres={terres} terresParIle={terresParIle} />
          <p role="status" className="text-base text-muted">
            {SYSTEMES[langue].carte[surFiche && secours === "echec" ? "echecFiche" : secours]}
          </p>
        </div>
      ) : (
        <div
          ref={conteneur}
          aria-busy={!prete}
          className={`${surFiche ? "h-48" : "h-72"} w-full overflow-hidden rounded-2xl bg-sea`}
        />
      )}
      {!secours &&
        ancres.map(({ systeme, element }) => createPortal(<MarqueurSysteme systeme={systeme} />, element, systeme.id))}
    </div>
  );
}
