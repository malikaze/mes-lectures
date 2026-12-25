-- Mes lectures : comptes, copie de la bibliothèque, communauté. À coller dans Supabase (SQL Editor).
-- Règle générale : rien n'est lisible sans être connecté, et chacun n'écrit que ce qui lui appartient.
create schema if not exists prive;
revoke all on schema prive from public, anon;
grant usage on schema prive to authenticated;

-- 1. Comptes. Région seulement : ni adresse, ni position, ni e-mail dans cette table.
create table public.profils (
  id uuid primary key references auth.users on delete cascade,
  prenom text not null check (char_length(prenom) between 1 and 30),
  pseudo text not null check (pseudo ~ '^[a-z0-9._]{3,24}$'),
  region text not null check (region in ('Auvergne-Rhône-Alpes','Bourgogne-Franche-Comté','Bretagne','Centre-Val de Loire','Corse','Grand Est','Guadeloupe','Guyane','Hauts-de-France','Île-de-France','La Réunion','Martinique','Mayotte','Normandie','Nouvelle-Aquitaine','Occitanie','Pays de la Loire','Provence-Alpes-Côte d’Azur','Belgique','Luxembourg','Québec','Suisse','Autre région')),
  bio text not null default '' check (char_length(bio) <= 150),
  instagram text check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  tiktok text check (tiktok ~ '^[A-Za-z0-9._]{2,24}$'),
  photo text check (photo ~ ('^' || id::text || '/[a-z0-9-]+\.jpg$')),
  quinze_ans boolean not null check (quinze_ans),
  cree_le timestamptz not null default now(),
  unique (pseudo)
);

-- 2. Copie en ligne de la bibliothèque, visible par son propriétaire seulement.
create table public.bibliotheques (
  id uuid primary key default gen_random_uuid(),
  proprietaire uuid not null default auth.uid() references public.profils on delete cascade,
  contenu jsonb not null check (pg_column_size(contenu) < 5000000),
  cree_le timestamptz not null default now()
);
create index on public.bibliotheques (proprietaire, cree_le desc);
-- Chaque sauvegarde est une nouvelle version : une erreur ne peut pas écraser la précédente.
-- Gardées : les 10 dernières, plus la dernière de chacun des 30 derniers jours utilisés.
create function prive.ranger_copies() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.bibliotheques b using (
    select id, row_number() over (order by cree_le desc, id) rang,
      row_number() over (partition by cree_le::date order by cree_le desc, id) du_jour,
      dense_rank() over (order by cree_le::date desc) jour
    from public.bibliotheques where proprietaire = new.proprietaire) v
  where b.id = v.id and v.rang > 10 and not (v.du_jour = 1 and v.jour <= 30);
  return null;
end $$;
create trigger ranger after insert on public.bibliotheques for each row execute function prive.ranger_copies();

-- Résumé du suivi montré aux lecteurs, seulement si la personne l'a choisi. Pas de ligne = suivi privé.
create table public.suivis_partages (
  id uuid primary key default auth.uid() references public.profils on delete cascade,
  contenu jsonb not null check (pg_column_size(contenu) < 20000)
);

-- 3. Relations
create table public.abonnements (
  abonne uuid not null default auth.uid() references public.profils on delete cascade,
  suivi uuid not null references public.profils on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (abonne, suivi), check (abonne <> suivi)
);
create index on public.abonnements (suivi);
create table public.blocages (
  bloqueur uuid not null default auth.uid() references public.profils on delete cascade,
  bloque uuid not null references public.profils on delete cascade,
  primary key (bloqueur, bloque), check (bloqueur <> bloque)
);
create index on public.blocages (bloque);
create function prive.bloques(autre uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocages where (bloqueur = auth.uid() and bloque = autre) or (bloqueur = autre and bloque = auth.uid())) $$;
create function prive.je_suis(autre uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.abonnements where abonne = auth.uid() and suivi = autre) $$;
create function prive.me_bloque(autre uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocages where bloqueur = autre and bloque = auth.uid()) $$;
-- Seul le nombre d'abonnés est public, pas la liste.
create function public.compter_abonnes(qui uuid) returns bigint language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null or prive.bloques(qui) then 0 else (select count(*) from public.abonnements where suivi = qui) end $$;
-- Bloquer coupe aussi les abonnements, dans les deux sens.
create function prive.couper() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.abonnements where (abonne = new.bloqueur and suivi = new.bloque) or (abonne = new.bloque and suivi = new.bloqueur);
  return null;
end $$;
create trigger couper after insert on public.blocages for each row execute function prive.couper();

-- 4. Stories, et stories « à la une » du profil
create table public.stories (
  id uuid primary key default gen_random_uuid(),
  auteur uuid not null default auth.uid() references public.profils on delete cascade,
  photo text not null unique check (photo ~ ('^' || auteur::text || '/[a-z0-9-]+\.jpg$')),
  texte text not null default '' check (char_length(texte) <= 120),
  livre_titre text check (char_length(livre_titre) <= 160),
  livre_auteur text check (char_length(livre_auteur) <= 100),
  livre_couverture text check (livre_couverture ~ '^o[0-9]{1,12}$'),
  genre text check (char_length(genre) <= 40),
  abonnes_seulement boolean not null default false,
  a_la_une text check (char_length(a_la_une) between 1 and 20),
  masquee boolean not null default false,
  cree_le timestamptz not null default now()
);
create index on public.stories (auteur, cree_le desc);
create index on public.stories (cree_le desc);
-- Après 24 heures, seul l'auteur revoit sa story, sauf si elle est à la une.
create function prive.visible(p public.stories) returns boolean language sql stable security definer set search_path = '' as $$
  select p.auteur = auth.uid() or (not p.masquee and (p.a_la_une is not null or p.cree_le > now() - interval '24 hours')
    and not prive.bloques(p.auteur) and (not p.abonnes_seulement or prive.je_suis(p.auteur))) $$;
create function prive.story_visible(cible uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.stories p where p.id = cible and prive.visible(p)) $$;
create function prive.photo_visible(chemin text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.stories p where p.photo = chemin and prive.visible(p))
      or exists (select 1 from public.profils f where f.photo = chemin and not prive.bloques(f.id)) $$;

create table public.jaimes (
  story uuid not null references public.stories on delete cascade,
  lecteur uuid not null default auth.uid() references public.profils on delete cascade,
  primary key (story, lecteur)
);

-- 5. Signalements : écrits par les lecteurs, lus seulement depuis Supabase.
create table public.signalements (
  id uuid primary key default gen_random_uuid(),
  par uuid not null default auth.uid() references public.profils on delete cascade,
  story uuid references public.stories on delete cascade,
  profil uuid references public.profils on delete cascade,
  raison text not null check (char_length(raison) between 1 and 300),
  cree_le timestamptz not null default now(),
  check (num_nonnulls(story, profil) = 1),
  unique (par, story), unique (par, profil)
);
-- Trois lecteurs différents signalent la même story : masquée en attendant une vérification.
create function prive.masquer() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.signalements where story = new.story) >= 3 then
    update public.stories set masquee = true where id = new.story;
  end if;
  return null;
end $$;
create trigger masquer after insert on public.signalements for each row when (new.story is not null) execute function prive.masquer();

-- 6. Freins contre les abus : nombre d'envois par heure
create function prive.frein() returns trigger language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  execute format('select count(*) from public.%I where %I = $1 and cree_le > now() - interval ''1 hour''', tg_table_name, tg_argv[0]) into n using auth.uid();
  if n >= tg_argv[1]::int then raise exception 'Trop d’envois. Réessaie plus tard.'; end if;
  return new;
end $$;
create trigger frein before insert on public.stories for each row execute function prive.frein('auteur','20');
create trigger frein before insert on public.signalements for each row execute function prive.frein('par','20');
create trigger frein before insert on public.bibliotheques for each row execute function prive.frein('proprietaire','120');

-- 7. Supprimer son compte : efface tout ce qui en dépend (l'application retire d'abord les fichiers photo).
create function public.supprimer_mon_compte() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid() $$;

-- 8. Droits : on retire tout, puis on ouvre le strict nécessaire, colonne par colonne.
revoke all on all tables in schema public from public, anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema prive from public, anon, authenticated;
grant execute on function public.compter_abonnes(uuid) to authenticated;
grant execute on function prive.bloques(uuid), prive.me_bloque(uuid), prive.je_suis(uuid), prive.visible(public.stories), prive.story_visible(uuid), prive.photo_visible(text) to authenticated;
grant execute on function public.supprimer_mon_compte() to authenticated;
grant select, insert (id,prenom,pseudo,region,bio,instagram,tiktok,photo,quinze_ans), update (prenom,pseudo,region,bio,instagram,tiktok,photo) on public.profils to authenticated;
grant select, delete, insert (contenu) on public.bibliotheques to authenticated;
grant select, delete, insert (contenu), update (contenu) on public.suivis_partages to authenticated;
grant select, delete, insert (suivi) on public.abonnements to authenticated;
grant select, delete, insert (bloque) on public.blocages to authenticated;
grant select, delete, insert (photo,texte,livre_titre,livre_auteur,livre_couverture,genre,abonnes_seulement,a_la_une), update (texte,a_la_une) on public.stories to authenticated;
grant select, delete, insert (story) on public.jaimes to authenticated;
grant insert (story,profil,raison) on public.signalements to authenticated;

alter table public.profils enable row level security;
alter table public.bibliotheques enable row level security;
alter table public.suivis_partages enable row level security;
alter table public.abonnements enable row level security;
alter table public.blocages enable row level security;
alter table public.stories enable row level security;
alter table public.jaimes enable row level security;
alter table public.signalements enable row level security;

create policy voir on public.profils for select to authenticated using (not prive.me_bloque(id));
create policy creer on public.profils for insert to authenticated with check (id = auth.uid());
create policy changer on public.profils for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy a_moi on public.bibliotheques for all to authenticated using (proprietaire = auth.uid()) with check (proprietaire = auth.uid());
create policy voir on public.suivis_partages for select to authenticated using (not prive.bloques(id));
create policy partager on public.suivis_partages for insert to authenticated with check (id = auth.uid());
create policy changer on public.suivis_partages for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy retirer on public.suivis_partages for delete to authenticated using (id = auth.uid());
create policy voir on public.abonnements for select to authenticated using (abonne = auth.uid() or suivi = auth.uid());
create policy suivre on public.abonnements for insert to authenticated with check (abonne = auth.uid() and not prive.bloques(suivi));
create policy arreter on public.abonnements for delete to authenticated using (abonne = auth.uid() or suivi = auth.uid());
create policy a_moi on public.blocages for all to authenticated using (bloqueur = auth.uid()) with check (bloqueur = auth.uid());
create policy voir on public.stories for select to authenticated using (auteur = auth.uid() or prive.visible(stories));
create policy publier on public.stories for insert to authenticated with check (auteur = auth.uid());
create policy corriger on public.stories for update to authenticated using (auteur = auth.uid()) with check (auteur = auth.uid());
create policy retirer on public.stories for delete to authenticated using (auteur = auth.uid());
create policy voir on public.jaimes for select to authenticated using (lecteur = auth.uid() or exists (select 1 from public.stories s where s.id = story and s.auteur = auth.uid()));
create policy aimer on public.jaimes for insert to authenticated with check (lecteur = auth.uid() and prive.story_visible(story));
create policy retirer on public.jaimes for delete to authenticated using (lecteur = auth.uid());
create policy signaler on public.signalements for insert to authenticated with check (par = auth.uid());

-- 9. Photos : espace privé, JPEG de 2 Mo au plus, dossier au nom du compte.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('photos','photos',false,2097152,array['image/jpeg']);
create policy photos_voir on storage.objects for select to authenticated using (bucket_id = 'photos' and ((storage.foldername(name))[1] = auth.uid()::text or prive.photo_visible(name)));
create policy photos_ajouter on storage.objects for insert to authenticated with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_retirer on storage.objects for delete to authenticated using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
