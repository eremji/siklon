-- Historique des alertes (US-09).

-- Une ligne par période d'alerte d'une île : vigilance Météo-France (jaune, orange, rouge, violet,
-- gris ; le vert n'est pas une alerte) ou watch/warning NHC (HWR, TWR, HWA, TWA), une période par
-- code et par système. Une période close n'est jamais effacée. L'île est désignée par son
-- identifiant d'URL (src/lib/iles.ts).
create table public.historique_alertes (
  id bigint generated always as identity primary key,
  ile text not null,
  source text not null check (source in ('meteo-france', 'nhc')),
  niveau text not null,
  -- Identifiant NHC du système (al052027) : celui de l'alerte NHC, ou pour une vigilance le système
  -- le plus proche qui menaçait l'île à son ouverture (RADIUS_WATCH_KM). Null : aucun cyclone.
  systeme_id text,
  -- Heure de la source : bulletin Météo-France ou avis NHC qui ouvre la période.
  debut timestamptz not null,
  -- Heure du bulletin qui change le niveau, ou de la lecture NHC qui ne montre plus l'alerte.
  -- Null : en cours.
  fin timestamptz,
  cree_le timestamptz not null default current_timestamp,
  check (fin is null or fin >= debut)
);

-- Une seule période ouverte par île, source, système et niveau : deux vérifications simultanées
-- n'enregistrent qu'une fois la même ouverture.
create unique index historique_alertes_ouverte
  on public.historique_alertes (ile, source, coalesce(systeme_id, ''), niveau)
  where fin is null;

-- Comme pour les autres tables : RLS activé, aucune politique pour anon et authenticated.
-- La vérification des alertes (siklon_comptes) ouvre et clôt les périodes, sans jamais les
-- supprimer ; le site (siklon_lecture) les lit seulement.
alter table public.historique_alertes enable row level security;

grant select, insert, update on public.historique_alertes to siklon_comptes;
grant select on public.historique_alertes to siklon_lecture;
create policy comptes on public.historique_alertes for all to siklon_comptes using (true) with check (true);
create policy lecture on public.historique_alertes for select to siklon_lecture using (true);
