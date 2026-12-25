-- Messages privés entre deux lecteurs. À lancer après communaute.sql.
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  de uuid not null default auth.uid() references public.profils on delete cascade,
  a uuid not null references public.profils on delete cascade,
  texte text not null check (char_length(btrim(texte)) between 1 and 1000),
  lu_le timestamptz,
  cree_le timestamptz not null default now(),
  check (de <> a)
);
create index on public.messages (de, a, cree_le desc);
create index on public.messages (a, de, cree_le desc);

-- Freins : 300 messages par heure, et 3 au plus à quelqu'un qui ne te suit pas et n'a pas encore répondu.
create function prive.frein_message() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.abonnements where abonne = new.a and suivi = auth.uid())
    and not exists (select 1 from public.messages where de = new.a and a = auth.uid())
    and (select count(*) from public.messages where de = auth.uid() and a = new.a) >= 3 then
    raise exception 'Attends sa réponse avant d’écrire encore.';
  end if;
  return new;
end $$;
create trigger frein before insert on public.messages for each row execute function prive.frein('de','300');
create trigger frein_message before insert on public.messages for each row execute function prive.frein_message();

-- Une ligne par personne : dernier message, nombre de non lus, et si j'ai déjà répondu.
create function public.mes_conversations() returns table (autre uuid, texte text, de uuid, cree_le timestamptz, non_lus bigint, repondu boolean)
language sql stable security invoker set search_path = '' as $$
  select x.autre, (array_agg(x.texte order by x.cree_le desc))[1], (array_agg(x.de order by x.cree_le desc))[1], max(x.cree_le),
    count(*) filter (where x.a = auth.uid() and x.lu_le is null), bool_or(x.de = auth.uid())
  from (select case when m.de = auth.uid() then m.a else m.de end autre, m.* from public.messages m where auth.uid() in (m.de, m.a)) x
  group by x.autre order by max(x.cree_le) desc limit 200 $$;

revoke all on public.messages from public, anon, authenticated;
revoke all on function public.mes_conversations() from public, anon, authenticated;
revoke all on function prive.frein_message() from public, anon, authenticated;
grant select, delete, insert (a, texte), update (lu_le) on public.messages to authenticated;
grant execute on function public.mes_conversations() to authenticated;

alter table public.messages enable row level security;
create policy voir on public.messages for select to authenticated using (de = auth.uid() or a = auth.uid());
create policy ecrire on public.messages for insert to authenticated with check (de = auth.uid() and not prive.bloques(a));
create policy lire on public.messages for update to authenticated using (a = auth.uid()) with check (a = auth.uid());
create policy retirer on public.messages for delete to authenticated using (de = auth.uid());
