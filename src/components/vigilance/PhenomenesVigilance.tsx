import type { Ile } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { formaterHeureAntilles } from "@/lib/nhc/fraicheur";
import type { AlerteIle } from "@/lib/partage/ile";
import { ALERTE } from "@/lib/textes/alerte";
import { PHENOMENES_TEXTES } from "@/lib/textes/phenomenes";
import { chronologieEnMots } from "@/lib/vigilance/chronologieEnMots";
import { phenomenesEnVigilance } from "@/lib/vigilance/ordrePhenomenes";
import { COULEURS_VIGILANCE } from "./BandeauVigilance";
import { IconePhenomene } from "./IconesPhenomenes";

const majuscule = (mot: string) => mot.charAt(0).toUpperCase() + mot.slice(1);

/**
 * US-30 : les phénomènes en vigilance Météo-France de l'île (vent, pluie et orages, vagues et
 * submersion, cyclone), une ligne par phénomène au moins jaune. Rien quand tout est vert.
 */
export function PhenomenesVigilance({ ile, alerte, maintenant, langue }: {
  ile: Ile;
  alerte: AlerteIle;
  maintenant: Date;
  langue: Langue;
}) {
  if (alerte.source !== "meteo-france" || alerte.etat.etat !== "ok") return null;
  const { phenomenes = [], misAJour } = alerte.etat;
  const lignes = phenomenesEnVigilance(phenomenes);
  if (lignes.length === 0) return null;

  const textes = PHENOMENES_TEXTES[langue];
  const vigilance = ALERTE[langue].vigilance;
  // Identifiant propre à l'île : Next garde la page précédente dans le DOM.
  const titre = `titre-phenomenes-${ile.slug}`;
  return (
    <section aria-labelledby={titre} className="flex flex-col gap-2">
      <h2 id={titre} className="text-xl font-bold">
        {textes.titre}
      </h2>
      <ul className="flex flex-col">
        {lignes.map((p) => (
          <li key={p.phenomene} className="flex flex-col gap-1 border-b border-soft py-3 first:border-t">
            <div className="flex items-center gap-3">
              <IconePhenomene phenomene={p.phenomene} />
              <h3 className="flex-1 text-base font-bold">{textes.noms[p.phenomene]}</h3>
              <span className={`rounded-full px-3 py-1 text-sm font-bold ${COULEURS_VIGILANCE[p.niveau]}`}>
                {majuscule(textes.couleurs[p.niveau])}
              </span>
            </div>
            <p className="text-base text-muted">{chronologieEnMots(p.chronologie, maintenant, ile.fuseau, langue)}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted">
        {vigilance.source(formaterHeureAntilles(misAJour, langue), vigilance.fuseau)}
      </p>
    </section>
  );
}
