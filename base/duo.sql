-- Lecture à deux : un livre partagé par deux lecteurs, avec des réactions fermées jusqu'à la bonne page. À lancer après messages.sql.
-- Les tables ne sont ouvertes à personne : tout passe par les fonctions ci-dessous. Le contenu d'une réaction ne quitte jamais la base
-- avant que l'autre lecteur soit arrivé à sa page, même si l'application est modifiée.
create table public.duos (
  id uuid primary key default gen_random_uuid(),
  de uuid not null default auth.uid() references public.profils on delete cascade,
  a uuid not null references public.profils on delete cascade,
  titre text not null check (char_length(btrim(titre)) between 1 and 160),
  auteur text not null default '' check (char_length(auteur) <= 100),
  couverture text check (couverture ~ '^(o[0-9]{1,12}|i[0-9X,]{1,80})$'),
  accepte_le timestamptz,
  cree_le timestamptz not null default now(),
  check (de <> a)
);
create index on public.duos (de, cree_le desc);
create index on public.duos (a);

-- Où en est chacun, dans sa propre édition. La note n'existe qu'une fois le livre fini.
create table public.duo_lecteurs (
  duo uuid not null references public.duos on delete cascade,
  lecteur uuid not null references public.profils on delete cascade,
  page int not null default 0 check (page >= 0),
  pages int not null check (pages between 1 and 20000),
  note numeric(2,1) check (note between 0.5 and 5 and note * 2 = trunc(note * 2)),
  primary key (duo, lecteur),
  check (page <= pages), check (note is null or page = pages)
);
create index on public.duo_lecteurs (lecteur);

create table public.reactions (
  id uuid primary key default gen_random_uuid(),
  duo uuid not null references public.duos on delete cascade,
  auteur uuid not null default auth.uid() references public.profils on delete cascade,
  genre text not null check (genre in ('mot','chat','emoji','selfie')),
  texte text not null default '' check (char_length(texte) <= 300),
  chat text check (chat in ('rire','choc','larmes','amour','savais','louche','rage','peur','brise','gene','fondre','dodo')),
  photo text unique check (photo ~ ('^' || auteur::text || '/[a-z0-9-]+\.jpg$')),
  page int not null, pages int not null check (pages between 1 and 20000 and page between 0 and pages),
  aimee boolean not null default false,
  vue_le timestamptz,
  cree_le timestamptz not null default now(),
  check (case genre when 'mot' then btrim(texte) <> '' and chat is null and photo is null
                    when 'chat' then chat is not null and texte = '' and photo is null
                    when 'emoji' then char_length(texte) between 1 and 16 and chat is null and photo is null
                    else photo is not null and char_length(texte) <= 80 end)
);
create index on public.reactions (duo, cree_le);
create index on public.reactions (auteur, cree_le desc);

create trigger frein before insert on public.duos for each row execute function prive.frein('de','20');
create trigger frein before insert on public.reactions for each row execute function prive.frein('auteur','120');

-- La même page dans une autre édition, arrondie vers le haut : une réaction ne s'ouvre jamais trop tôt.
create function prive.page_chez(page int, pages int, ici int) returns int language sql immutable set search_path = '' as $$
  select ((page::bigint * ici + pages - 1) / pages)::int $$;

-- L'autre lecteur d'un duo accepté dont je fais partie, sinon rien. Un blocage ferme tout, dans les deux sens.
create function prive.duo_autre(cible uuid) returns uuid language sql stable security definer set search_path = '' as $$
  select case when d.de = auth.uid() then d.a else d.de end from public.duos d
  where d.id = cible and d.accepte_le is not null and auth.uid() in (d.de, d.a)
    and not prive.bloques(case when d.de = auth.uid() then d.a else d.de end) $$;

create function prive.duo_exiger(cible uuid) returns uuid language plpgsql stable security definer set search_path = '' as $$
declare autre uuid := prive.duo_autre(cible);
begin
  if autre is null then raise exception 'Cette lecture à deux n’est plus disponible.'; end if;
  return autre;
end $$;

-- Une réaction de l'autre est ouverte quand j'ai atteint sa page.
create function prive.reaction_ouverte(r public.reactions) returns boolean language sql stable security definer set search_path = '' as $$
  select r.auteur = prive.duo_autre(r.duo) and exists (select 1 from public.duo_lecteurs l
    where l.duo = r.duo and l.lecteur = auth.uid() and l.page >= prive.page_chez(r.page, r.pages, l.pages)) $$;

-- Les selfies suivent la même règle que le texte.
create or replace function prive.photo_visible(chemin text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.stories p where p.photo = chemin and prive.visible(p))
      or exists (select 1 from public.profils f where f.photo = chemin and not prive.bloques(f.id))
      or exists (select 1 from public.reactions r where r.photo = chemin and prive.reaction_ouverte(r)) $$;

create function public.duo_inviter(qui uuid, titre text, auteur text, couverture text, page int, pages int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare moi uuid := auth.uid(); neuf uuid;
begin
  if moi is null or qui is null or qui = moi or prive.bloques(qui)
    or (select count(*) from public.profils p where p.id in (moi, qui)) < 2 then
    raise exception 'Tu ne peux pas inviter cette personne.'; end if;
  perform pg_advisory_xact_lock(hashtextextended(least(moi, qui)::text || greatest(moi, qui)::text, 0));
  if exists (select 1 from public.duos d where least(d.de, d.a) = least(moi, qui) and greatest(d.de, d.a) = greatest(moi, qui)
      and lower(btrim(d.titre)) = lower(btrim(duo_inviter.titre))) then
    raise exception 'Vous avez déjà une lecture à deux pour ce livre.'; end if;
  if (select count(*) from public.duos d where d.de = moi and d.a = qui and d.accepte_le is null) >= 3 then
    raise exception 'Attends sa réponse avant d’inviter encore.'; end if;
  insert into public.duos (de, a, titre, auteur, couverture)
    values (moi, qui, btrim(duo_inviter.titre), coalesce(duo_inviter.auteur, ''), nullif(duo_inviter.couverture, '')) returning id into neuf;
  insert into public.duo_lecteurs (duo, lecteur, page, pages) values
    (neuf, moi, least(greatest(duo_inviter.page, 0), duo_inviter.pages), duo_inviter.pages), (neuf, qui, 0, duo_inviter.pages);
  return neuf;
end $$;

create function public.duo_accepter(cible uuid, page int, pages int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.duos d set accepte_le = now() where d.id = cible and d.a = auth.uid() and d.accepte_le is null and not prive.bloques(d.de);
  if not found then raise exception 'Cette invitation n’est plus disponible.'; end if;
  update public.duo_lecteurs l set page = least(greatest(duo_accepter.page, 0), duo_accepter.pages), pages = duo_accepter.pages
    where l.duo = cible and l.lecteur = auth.uid();
end $$;

-- Refuser, annuler une invitation ou arrêter : la lecture et ses réactions disparaissent pour les deux.
create function public.duo_quitter(cible uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.duos d where d.id = cible and auth.uid() in (d.de, d.a) $$;

create function public.duo_avancer(cible uuid, page int, pages int, note numeric) returns void
language sql security definer set search_path = '' as $$
  update public.duo_lecteurs l set page = least(greatest(duo_avancer.page, 0), duo_avancer.pages), pages = duo_avancer.pages,
    note = case when duo_avancer.page >= duo_avancer.pages then nullif(duo_avancer.note, 0) end
  where l.duo = cible and l.lecteur = auth.uid() $$;

create function public.duo_reagir(cible uuid, genre text, texte text, chat text, photo text, page int, pages int) returns uuid
language plpgsql security definer set search_path = '' as $$
declare neuf uuid;
begin
  perform prive.duo_exiger(cible);
  insert into public.reactions (duo, auteur, genre, texte, chat, photo, page, pages)
    values (cible, auth.uid(), duo_reagir.genre, btrim(coalesce(duo_reagir.texte, '')), duo_reagir.chat, duo_reagir.photo, duo_reagir.page, duo_reagir.pages)
    returning id into neuf;
  return neuf;
end $$;

create function public.duo_aimer(reaction uuid, oui boolean) returns void language sql security definer set search_path = '' as $$
  update public.reactions r set aimee = oui where r.id = reaction and prive.reaction_ouverte(r) $$;

create function public.duo_effacer(reaction uuid) returns void language sql security definer set search_path = '' as $$
  delete from public.reactions r where r.id = reaction and r.auteur = auth.uid() $$;

-- Une ligne par lecture à deux. De la prochaine réaction fermée, on ne donne que la page et le genre.
create function public.mes_duos() returns table (id uuid, recue boolean, accepte boolean, titre text, auteur text, couverture text,
  autre uuid, prenom text, pseudo text, photo text, page int, pages int, sa_page int, il_a_fini boolean, ma_note numeric, sa_note numeric,
  fermees int, nouvelles int, prochaine int, prochain_genre text, cree_le timestamptz)
language sql stable security definer set search_path = '' as $$
  select d.id, d.a = auth.uid(), d.accepte_le is not null, d.titre, d.auteur, d.couverture, p.id, p.prenom, p.pseudo, p.photo,
    m.page, m.pages, case when d.accepte_le is not null then least(m.pages, (o.page::bigint * m.pages / o.pages)::int) end,
    d.accepte_le is not null and o.page = o.pages, m.note,
    case when d.accepte_le is not null and m.note is not null then o.note end,
    coalesce(r.fermees, 0)::int, coalesce(r.nouvelles, 0)::int, r.prochaine, r.prochain_genre, d.cree_le
  from public.duos d
  join public.duo_lecteurs m on m.duo = d.id and m.lecteur = auth.uid()
  join public.duo_lecteurs o on o.duo = d.id and o.lecteur <> auth.uid()
  join public.profils p on p.id = o.lecteur
  left join lateral (
    select count(*) filter (where x.ou > m.page) fermees, count(*) filter (where x.ou <= m.page and x.vue_le is null) nouvelles,
      min(x.ou) filter (where x.ou > m.page) prochaine,
      (array_agg(x.genre order by x.ou, x.cree_le) filter (where x.ou > m.page))[1] prochain_genre
    from (select e.genre, e.vue_le, e.cree_le, prive.page_chez(e.page, e.pages, m.pages) ou
      from public.reactions e where e.duo = d.id and e.auteur = o.lecteur) x) r on true
  where auth.uid() in (d.de, d.a) and not prive.bloques(p.id)
  order by d.cree_le desc limit 100 $$;

-- Les réactions d'une lecture, pages converties dans mon édition. « regarder » marque comme vues celles qui sont ouvertes. Celles de l'autre que je n'ai pas atteintes arrivent vides.
create function public.duo_lire(cible uuid, regarder boolean default true) returns table (id uuid, a_moi boolean, genre text, page int, fermee boolean,
  texte text, chat text, photo text, aimee boolean, vue boolean, nouvelle boolean, cree_le timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare autre uuid := prive.duo_exiger(cible); m public.duo_lecteurs; o public.duo_lecteurs; lues uuid[];
begin
  select * into m from public.duo_lecteurs l where l.duo = cible and l.lecteur = auth.uid();
  select * into o from public.duo_lecteurs l where l.duo = cible and l.lecteur = autre;
  with v as (update public.reactions r set vue_le = now() where r.duo = cible and r.auteur = autre and r.vue_le is null and regarder
      and prive.page_chez(r.page, r.pages, m.pages) <= m.page returning r.id)
    select coalesce(array_agg(v.id), '{}') into lues from v;
  return query select r.id, x.mien, r.genre, x.ou, x.close,
      case when x.mien or not x.close then r.texte end, case when x.mien or not x.close then r.chat end, case when x.mien or not x.close then r.photo end,
      r.aimee, r.vue_le is not null, r.id = any(lues), r.cree_le
    from public.reactions r cross join lateral (select r.auteur = auth.uid() mien, prive.page_chez(r.page, r.pages, m.pages) ou,
      case when r.auteur = auth.uid() then prive.page_chez(r.page, r.pages, o.pages) > o.page
           else prive.page_chez(r.page, r.pages, m.pages) > m.page end close) x
    where r.duo = cible order by x.ou desc, r.cree_le desc limit 500;
end $$;

revoke all on public.duos, public.duo_lecteurs, public.reactions from public, anon, authenticated;
alter table public.duos enable row level security;
alter table public.duo_lecteurs enable row level security;
alter table public.reactions enable row level security;
revoke all on function prive.page_chez(int,int,int), prive.duo_autre(uuid), prive.duo_exiger(uuid), prive.reaction_ouverte(public.reactions) from public, anon, authenticated;
revoke all on function public.duo_inviter(uuid,text,text,text,int,int), public.duo_accepter(uuid,int,int), public.duo_quitter(uuid), public.duo_avancer(uuid,int,int,numeric),
  public.duo_reagir(uuid,text,text,text,text,int,int), public.duo_aimer(uuid,boolean), public.duo_effacer(uuid), public.mes_duos(), public.duo_lire(uuid,boolean) from public, anon, authenticated;
grant execute on function public.duo_inviter(uuid,text,text,text,int,int), public.duo_accepter(uuid,int,int), public.duo_quitter(uuid), public.duo_avancer(uuid,int,int,numeric),
  public.duo_reagir(uuid,text,text,text,text,int,int), public.duo_aimer(uuid,boolean), public.duo_effacer(uuid), public.mes_duos(), public.duo_lire(uuid,boolean) to authenticated;
