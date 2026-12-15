-- Arrêtés de catastrophe naturelle des communes des Antilles françaises (US-20) : base GASPAR du ministère de
-- la Transition écologique (Géorisques), fichier catnat_gaspar_AAAA-MM-JJ.csv. Seuls les types retenus pour un
-- cyclone sont gardés (SPEC.md, « Arrêtés de catastrophe naturelle ») ; le script d'import remplace tout.

create table public.catnat_imports (
  id bigint generated always as identity primary key,
  fichier text not null check (fichier ~ '^catnat_gaspar_[0-9]{4}-[0-9]{2}-[0-9]{2}\.csv$'),
  -- Date du fichier GASPAR, citée avec la source.
  millesime date not null,
  -- Îles dont au moins une commune figure dans le fichier : pour les autres, l'absence d'arrêté ne veut rien dire.
  iles text[] not null,
  -- Début du plus ancien événement gardé : avant, la base ne recense rien.
  premier_evenement date,
  nb_arretes integer not null check (nb_arretes >= 0),
  importe_le timestamptz not null default now()
);

create table public.catnat_arretes (
  id_gaspar text not null check (id_gaspar ~ '^[A-Z]{4}[0-9]{7}[A-Z]$'),
  code_commune char(5) not null check (code_commune ~ '^97[0-9]{3}$'),
  commune text not null check (commune <> ''),
  ile_slug text not null check (ile_slug ~ '^[a-z]+(-[a-z]+)*$'),
  type text not null check (type in ('VCY', 'CMV', 'ICB')),
  date_debut date not null,
  date_fin date not null check (date_fin >= date_debut),
  date_signature date not null,
  date_publication_jo date not null,
  primary key (id_gaspar, code_commune, type, date_debut)
);

create index catnat_arretes_ile_dates on public.catnat_arretes (ile_slug, date_debut, date_fin);

alter table public.catnat_imports enable row level security;
alter table public.catnat_arretes enable row level security;

grant select on public.catnat_imports, public.catnat_arretes to siklon_lecture;
grant select, insert, delete on public.catnat_imports, public.catnat_arretes to siklon_import;

create policy lecture on public.catnat_imports for select to siklon_lecture using (true);
create policy lecture on public.catnat_arretes for select to siklon_lecture using (true);
create policy import on public.catnat_imports for all to siklon_import using (true) with check (true);
create policy import on public.catnat_arretes for all to siklon_import using (true) with check (true);
