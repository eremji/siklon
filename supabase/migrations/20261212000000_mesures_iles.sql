-- Mesures relevées sur les îles pendant les cyclones passés (US-19) : données climatologiques de base
-- horaires de Météo-France. Seul l'extrême de chaque grandeur est gardé, calculé par le script d'import.
-- Pas de clé étrangère vers hurdat2_tempetes : l'import HURDAT2 vide cette table puis la remplit.

create table public.mesures_imports (
  id bigint generated always as identity primary key,
  fichiers text[] not null check (cardinality(fichiers) > 0),
  -- Saisons couvertes : hors de cette période, l'absence de mesure ne veut rien dire.
  premiere_annee smallint not null check (premiere_annee between 1850 and 2100),
  derniere_annee smallint not null check (derniere_annee between premiere_annee and 2100),
  nb_mesures integer not null check (nb_mesures >= 0),
  importe_le timestamptz not null default now()
);

create table public.mesures_iles (
  ile_slug text not null check (ile_slug ~ '^[a-z]+(-[a-z]+)*$'),
  tempete_id text not null check (tempete_id ~ '^AL[0-9]{6}$'),
  grandeur text not null check (grandeur in ('rafale', 'vent', 'pression')),
  -- m/s pour la rafale et le vent moyen, hPa pour la pression au niveau de la mer.
  valeur real not null check (
    case when grandeur = 'pression' then valeur between 850 and 1100 else valeur between 0 and 130 end
  ),
  poste char(8) not null check (poste ~ '^[0-9]{8}$'),
  horodatage timestamptz not null,
  -- false : mesurée à un moment inconnu de l'heure qui précède horodatage.
  heure_exacte boolean not null,
  nb_releves integer not null check (nb_releves > 0),
  nb_heures integer not null check (nb_heures >= nb_releves),
  primary key (ile_slug, tempete_id, grandeur)
);

alter table public.mesures_imports enable row level security;
alter table public.mesures_iles enable row level security;

grant select on public.mesures_imports, public.mesures_iles to siklon_lecture;
grant select, insert, delete on public.mesures_imports, public.mesures_iles to siklon_import;

create policy lecture on public.mesures_imports for select to siklon_lecture using (true);
create policy lecture on public.mesures_iles for select to siklon_lecture using (true);
create policy import on public.mesures_imports for all to siklon_import using (true) with check (true);
create policy import on public.mesures_iles for all to siklon_import using (true) with check (true);
