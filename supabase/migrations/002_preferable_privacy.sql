-- ============================================================================
-- Migration 002: Preferable Sharing, Profile Privacy, Avatars & Presence Defaults
-- ============================================================================

-- 1. PROFILES: Privacy flags, Private Avatar path/visibility, & Presence defaults
alter table public.profiles
  add column if not exists bio text,
  add column if not exists avatar_path text,
  add column if not exists avatar_visibility text not null default 'public'
    check (avatar_visibility in ('public', 'private', 'preferable')),
  add column if not exists show_display_name boolean not null default true,
  add column if not exists show_bio boolean not null default true,
  add column if not exists show_skills boolean not null default true,
  add column if not exists show_pins boolean not null default true,
  add column if not exists timezone text not null default 'Asia/Dhaka',
  add column if not exists prayer_school text not null default 'Hanafi';

-- 2. POSTS: Add visibility ('public' | 'private' | 'preferable') & sync trigger
alter table public.posts
  add column if not exists visibility text
    check (visibility in ('public', 'private', 'preferable'));

update public.posts
  set visibility = case when coalesce(is_public, true) then 'public' else 'private' end
  where visibility is null;

alter table public.posts
  alter column visibility set default 'public',
  alter column visibility set not null;

create index if not exists idx_posts_visibility_created
  on public.posts (visibility, created_at desc);

create or replace function public.sync_post_visibility()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if new.visibility is not null then
      new.is_public := (new.visibility = 'public');
    elsif new.is_public is not null then
      new.visibility := case when new.is_public then 'public' else 'private' end;
    else
      new.visibility := 'public';
      new.is_public := true;
    end if;
  elsif tg_op = 'UPDATE' then
    if new.visibility is distinct from old.visibility then
      new.is_public := (new.visibility = 'public');
    elsif new.is_public is distinct from old.is_public then
      new.visibility := case when new.is_public then 'public' else 'private' end;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_post_visibility on public.posts;
create trigger trg_sync_post_visibility
  before insert or update on public.posts
  for each row execute function public.sync_post_visibility();

-- 3. POST SHARES & AVATAR SHARES TABLES
create table if not exists public.post_shares (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  shared_with_user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, shared_with_user_id)
);

create index if not exists idx_post_shares_post on public.post_shares (post_id);
create index if not exists idx_post_shares_recipient on public.post_shares (shared_with_user_id);

alter table public.post_shares enable row level security;

drop policy if exists "Owners and recipients can view post shares" on public.post_shares;
create policy "Owners and recipients can view post shares"
  on public.post_shares for select
  using (auth.uid() = owner_id or auth.uid() = shared_with_user_id);

drop policy if exists "Owners can insert post shares" on public.post_shares;
create policy "Owners can insert post shares"
  on public.post_shares for insert
  with check (auth.uid() = owner_id);

drop policy if exists "Owners can delete post shares" on public.post_shares;
create policy "Owners can delete post shares"
  on public.post_shares for delete
  using (auth.uid() = owner_id);

create table if not exists public.avatar_shares (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  shared_with_user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (owner_id, shared_with_user_id)
);

create index if not exists idx_avatar_shares_owner on public.avatar_shares (owner_id);
create index if not exists idx_avatar_shares_recipient on public.avatar_shares (shared_with_user_id);

alter table public.avatar_shares enable row level security;

drop policy if exists "Owners and recipients can view avatar shares" on public.avatar_shares;
create policy "Owners and recipients can view avatar shares"
  on public.avatar_shares for select
  using (auth.uid() = owner_id or auth.uid() = shared_with_user_id);

drop policy if exists "Owners can insert avatar shares" on public.avatar_shares;
create policy "Owners can insert avatar shares"
  on public.avatar_shares for insert
  with check (auth.uid() = owner_id);

drop policy if exists "Owners can delete avatar shares" on public.avatar_shares;
create policy "Owners can delete avatar shares"
  on public.avatar_shares for delete
  using (auth.uid() = owner_id);

-- 4. POSTS RLS POLICIES (auto-detect author column: user_id vs author_id)
do $$
declare
  author_col text;
begin
  select column_name into author_col
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'posts'
    and column_name in ('user_id', 'author_id')
  order by case column_name when 'user_id' then 1 else 2 end
  limit 1;

  if author_col is null then
    raise exception 'Expected user_id or author_id column on public.posts';
  end if;

  execute 'drop policy if exists "Public posts or owner posts are readable" on public.posts';
  execute 'drop policy if exists "Visible posts are readable" on public.posts';
  execute format(
    $pol$
      create policy "Visible posts are readable"
        on public.posts for select
        using (
          visibility = 'public'
          or auth.uid() = %I
          or (
            visibility = 'preferable'
            and exists (
              select 1 from public.post_shares ps
              where ps.post_id = posts.id
                and ps.shared_with_user_id = auth.uid()
            )
          )
        )
    $pol$,
    author_col
  );

  execute 'drop policy if exists "Authenticated users can create own posts" on public.posts';
  execute format(
    'create policy "Authenticated users can create own posts" on public.posts for insert with check (auth.uid() = %I)',
    author_col
  );

  execute 'drop policy if exists "Owners can update own posts" on public.posts';
  execute format(
    'create policy "Owners can update own posts" on public.posts for update using (auth.uid() = %I) with check (auth.uid() = %I)',
    author_col,
    author_col
  );

  execute 'drop policy if exists "Owners can delete own posts" on public.posts';
  execute format(
    'create policy "Owners can delete own posts" on public.posts for delete using (auth.uid() = %I)',
    author_col
  );
end $$;

-- 5. SKILL PROGRESS VISIBILITY POLICY FOR VISITOR PROFILES
drop policy if exists "Publicly visible skill progress is readable" on public.skill_progress;
create policy "Publicly visible skill progress is readable"
  on public.skill_progress for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.profiles p
      where p.id = skill_progress.user_id
        and p.show_skills = true
    )
  );

-- 6. AVATAR VISIBILITY RPC & PRIVATE STORAGE BUCKET
create or replace function public.can_view_avatar(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = target_user_id
      and (
        p.id = auth.uid()
        or p.avatar_visibility = 'public'
        or (
          p.avatar_visibility = 'preferable'
          and auth.uid() is not null
          and exists (
            select 1
            from public.avatar_shares s
            where s.owner_id = p.id
              and s.shared_with_user_id = auth.uid()
          )
        )
      )
  );
$$;

revoke all on function public.can_view_avatar(uuid) from public;
grant execute on function public.can_view_avatar(uuid) to anon, authenticated;

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', false)
on conflict (id) do update set public = false;

drop policy if exists "Authorized viewers can read private avatars" on storage.objects;
create policy "Authorized viewers can read private avatars"
  on storage.objects for select
  to authenticated, anon
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.can_view_avatar(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "Users can upload own avatar" on storage.objects;
create policy "Users can upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users can update own avatar" on storage.objects;
create policy "Users can update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  )
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Users can delete own avatar" on storage.objects;
create policy "Users can delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
