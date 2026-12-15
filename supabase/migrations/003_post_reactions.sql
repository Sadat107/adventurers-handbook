-- ============================================================================
-- Migration 003: Unified 3-Reaction Heart System ('love' | 'broken' | 'giggles')
-- Strictly idempotent and additive; preserves all existing post_likes as 'love'.
-- ============================================================================

-- 1. Add reaction_type column and backfill existing rows to 'love'
alter table public.post_likes
  add column if not exists reaction_type text;

update public.post_likes
  set reaction_type = 'love'
  where reaction_type is null;

alter table public.post_likes
  alter column reaction_type set default 'love',
  alter column reaction_type set not null;

do $$
begin
  if exists (
    select 1 from pg_constraint
    where conrelid = 'public.post_likes'::regclass
      and conname = 'post_likes_reaction_type_check'
  ) then
    alter table public.post_likes drop constraint post_likes_reaction_type_check;
  end if;

  alter table public.post_likes
    add constraint post_likes_reaction_type_check
    check (reaction_type in ('love', 'broken', 'giggles'));
end
$$;

-- 2. Ensure one reaction per user per post without duplicating existing unique constraints
do $$
begin
  if not exists (
    select 1
    from pg_constraint c
    where c.conrelid = 'public.post_likes'::regclass
      and c.contype in ('u', 'p')
      and (
        select array_agg(att.attname::text order by att.attname)
        from unnest(c.conkey) as k(attnum)
        join pg_attribute att
          on att.attrelid = c.conrelid and att.attnum = k.attnum
      ) = array['post_id', 'user_id']
  ) then
    alter table public.post_likes
      add constraint post_likes_post_id_user_id_key unique (post_id, user_id);
  end if;
end
$$;

create index if not exists idx_post_likes_post_reaction
  on public.post_likes (post_id, reaction_type);

-- 3. RLS Policies: Allow users to insert/update/delete own rows and read visible post reactions
alter table public.post_likes enable row level security;

drop policy if exists "Users can view own likes" on public.post_likes;
drop policy if exists "Users can view reactions on visible posts" on public.post_likes;
create policy "Users can view reactions on visible posts"
  on public.post_likes for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.posts p
      where p.id = post_likes.post_id
        and (
          p.visibility = 'public'
          or p.user_id = auth.uid()
          or (
            p.visibility = 'preferable'
            and exists (
              select 1 from public.post_shares ps
              where ps.post_id = p.id
                and ps.shared_with_user_id = auth.uid()
            )
          )
        )
    )
  );

drop policy if exists "Users can insert own likes" on public.post_likes;
drop policy if exists "Users can insert own reactions" on public.post_likes;
create policy "Users can insert own reactions"
  on public.post_likes for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.posts p
      where p.id = post_likes.post_id
        and (
          p.visibility = 'public'
          or p.user_id = auth.uid()
          or (
            p.visibility = 'preferable'
            and exists (
              select 1 from public.post_shares ps
              where ps.post_id = p.id
                and ps.shared_with_user_id = auth.uid()
            )
          )
        )
    )
  );

drop policy if exists "Users can update own reactions" on public.post_likes;
create policy "Users can update own reactions"
  on public.post_likes for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own likes" on public.post_likes;
drop policy if exists "Users can delete own reactions" on public.post_likes;
create policy "Users can delete own reactions"
  on public.post_likes for delete
  using (auth.uid() = user_id);

-- 4. Keep posts.likes_count synced cleanly on insert/delete (and post_id move edge case)
create or replace function public.sync_post_likes_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.posts
      set likes_count = greatest(0, likes_count + 1)
      where id = new.post_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.posts
      set likes_count = greatest(0, likes_count - 1)
      where id = old.post_id;
    return old;
  elsif (tg_op = 'UPDATE') and (new.post_id is distinct from old.post_id) then
    update public.posts
      set likes_count = greatest(0, likes_count - 1)
      where id = old.post_id;
    update public.posts
      set likes_count = greatest(0, likes_count + 1)
      where id = new.post_id;
    return new;
  end if;
  return null;
end;
$$;

drop trigger if exists on_post_like_insert on public.post_likes;
create trigger on_post_like_insert
  after insert on public.post_likes
  for each row execute function public.sync_post_likes_count();

drop trigger if exists on_post_like_delete on public.post_likes;
create trigger on_post_like_delete
  after delete on public.post_likes
  for each row execute function public.sync_post_likes_count();
