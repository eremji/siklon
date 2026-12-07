import { choisirIle } from "@/app/[langue]/actions";
import { ChampLangueInterface } from "@/components/langue/ContexteLangue";
import { ILES, nomIle } from "@/lib/iles";
import type { Langue } from "@/lib/langues";
import { ACCUEIL } from "@/lib/textes/accueil";

/** US-24 (#197) : choix de l'île d'un visiteur sans compte, mémorisée sur son téléphone. */
export function ChoixIle({ langue, ileChoisie }: { langue: Langue; ileChoisie?: string }) {
  const textes = ACCUEIL[langue].choix;
  return (
    <form action={choisirIle} className="flex flex-col gap-3">
      <ChampLangueInterface />
      <label className="flex flex-col gap-1 text-base font-bold">
        {textes.champ}
        <select
          name="ile"
          required
          defaultValue={ileChoisie ?? ""}
          className="min-h-12 rounded-xl border border-field bg-surface px-3 text-base font-normal text-foreground"
        >
          {ileChoisie === undefined && <option value="" disabled hidden />}
          {ILES.map((ile) => (
            <option key={ile.slug} value={ile.slug}>
              {nomIle(ile, langue)}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="min-h-12 rounded-full bg-accent px-6 text-base font-bold text-on-accent">
        {textes.valider}
      </button>
    </form>
  );
}
