-- Arrêtés de catastrophe naturelle rapprochés des cyclones HURDAT2 (US-20) : un arrêté est lié à un cyclone pour
-- une île si son événement a au moins un jour local en commun avec la période où le centre était à moins de
-- RADIUS_WATCH_KM de l'île. Calculé par le script d'import catnat, à relancer après chaque import HURDAT2.
-- Pas de clé étrangère : l'import HURDAT2 vide ses tables puis les remplit, et un arrêté (id_gaspar) a une
-- ligne par commune dans catnat_arretes.

create table public.catnat_cyclones (
  ile_slug text not null check (ile_slug ~ '^[a-z]+(-[a-z]+)*$'),
  tempete_id text not null check (tempete_id ~ '^AL[0-9]{6}$'),
  id_gaspar text not null check (id_gaspar ~ '^[A-Z]{4}[0-9]{7}[A-Z]$'),
  primary key (ile_slug, tempete_id, id_gaspar)
);

alter table public.catnat_cyclones enable row level security;

grant select on public.catnat_cyclones to siklon_lecture;
grant select, insert, delete on public.catnat_cyclones to siklon_import;

create policy lecture on public.catnat_cyclones for select to siklon_lecture using (true);
create policy import on public.catnat_cyclones for all to siklon_import using (true) with check (true);
