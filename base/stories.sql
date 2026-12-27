-- Qui a vu une story, et réponse à une story par message privé. À lancer après messages.sql.
create table public.vues (
  story uuid not null references public.stories on delete cascade,
  lecteur uuid not null default auth.uid() references public.profils on delete cascade,
  vue_le timestamptz not null default now(),
  primary key (story, lecteur)
);
create index on public.vues (lecteur);
revoke all on public.vues from public, anon, authenticated;
grant select, insert (story) on public.vues to authenticated;
alter table public.vues enable row level security;
-- Seuls la personne qui a publié la story et le lecteur concerné voient la ligne. Personne ne peut l'écrire pour un autre.
create policy voir on public.vues for select to authenticated using (lecteur = auth.uid() or exists (select 1 from public.stories s where s.id = vues.story and s.auteur = auth.uid()));
create policy noter on public.vues for insert to authenticated with check (lecteur = auth.uid() and prive.story_visible(story)
  and not exists (select 1 from public.stories s where s.id = vues.story and s.auteur = auth.uid()));

-- Une réponse est un message privé à l'auteur de la story, et seulement si elle est visible par celui qui répond.
alter table public.messages add column story uuid references public.stories on delete set null;
create index on public.messages (story) where story is not null;
grant insert (story) on public.messages to authenticated;
drop policy ecrire on public.messages;
create policy ecrire on public.messages for insert to authenticated with check (de = auth.uid() and not prive.bloques(a)
  and (story is null or exists (select 1 from public.stories s where s.id = messages.story and s.auteur = messages.a)));
