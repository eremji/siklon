-- Événements des systèmes pour chaque île (US-29, livraison 3).

-- Une ligne par événement d'un système NHC pour une île qu'il menace : changement de catégorie annoncé
-- par un avis du NHC (categorie), ou estimation Siklon de son entrée dans le rayon de surveillance de
-- l'île (RADIUS_WATCH_KM) et de sa sortie. Un événement n'est jamais modifié ni effacé. L'île est
-- désignée par son identifiant d'URL (src/lib/iles.ts).
create table public.evenements_systemes (
  id bigint generated always as identity primary key,
  ile text not null,
  -- Identifiant NHC du système (al052027).
  systeme_id text not null,
  -- Nom du système dans cet avis (Kyle, Potential Tropical Cyclone Nine) : la ligne du fil le cite tel quel.
  nom text not null,
  sorte text not null check (sorte in ('categorie', 'entree-rayon', 'sortie-rayon')),
  -- Stade d'après l'avis : classification NHC (TD, TS…), HU1 à HU5 pour un ouragan.
  stade text not null,
  -- Numéro de l'avis NHC qui porte le changement, ou d'où vient l'estimation.
  avis_numero text not null,
  -- Heure d'émission de cet avis.
  heure timestamptz not null,
  cree_le timestamptz not null default current_timestamp,
  -- Deux vérifications simultanées n'enregistrent qu'une fois le même événement.
  unique (ile, systeme_id, sorte, avis_numero)
);

create index evenements_systemes_ile on public.evenements_systemes (ile, heure);

-- Comme pour les autres tables : RLS activé, aucune politique pour anon et authenticated.
-- La vérification des alertes (siklon_comptes) ajoute les événements et lit les derniers, sans
-- jamais les modifier ni les supprimer ; le site (siklon_lecture) les lit seulement.
alter table public.evenements_systemes enable row level security;

grant select, insert on public.evenements_systemes to siklon_comptes;
grant select on public.evenements_systemes to siklon_lecture;
create policy comptes on public.evenements_systemes for all to siklon_comptes using (true) with check (true);
create policy lecture on public.evenements_systemes for select to siklon_lecture using (true);
