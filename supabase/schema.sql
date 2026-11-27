-- ============================================================================
-- Adventurer's HandBook — Complete Supabase PostgreSQL Schema & RLS Policies
-- Run this entire file in the Supabase SQL Editor (Dashboard -> SQL Editor).
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. PROFILES ----------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  full_name text not null default 'Adventurer',
  email text,
  avatar_url text,
  gender text not null default 'prefer_not_to_say'
    check (gender in ('male', 'female', 'prefer_not_to_say')),
  theme text not null default 'off-white'
    check (theme in ('off-white', 'sky-blue', 'calm-pink', 'dark-blue', 'carbon-black', 'dark-smaragdine')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Profiles are publicly readable"
  on public.profiles for select
  using (true);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatically create a profile row when a new auth user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base_username text;
  final_username text;
begin
  base_username := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
    split_part(coalesce(new.email, 'adventurer'), '@', 1)
  );
  base_username := regexp_replace(lower(base_username), '[^a-z0-9_]+', '_', 'g');
  final_username := base_username || '_' || substr(new.id::text, 1, 6);

  insert into public.profiles (id, username, full_name, email, avatar_url, gender, theme)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'username', ''), final_username),
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'Adventurer'),
    new.email,
    new.raw_user_meta_data ->> 'avatar_url',
    case lower(coalesce(new.raw_user_meta_data ->> 'gender', ''))
      when 'male' then 'male'
      when 'female' then 'female'
      else 'prefer_not_to_say'
    end,
    case coalesce(nullif(new.raw_user_meta_data ->> 'theme', ''), 'off-white')
      when 'carbon-gray' then 'carbon-black'
      when 'off-white' then 'off-white'
      when 'sky-blue' then 'sky-blue'
      when 'calm-pink' then 'calm-pink'
      when 'dark-blue' then 'dark-blue'
      when 'carbon-black' then 'carbon-black'
      when 'dark-smaragdine' then 'dark-smaragdine'
      else 'off-white'
    end
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. SKILL PROGRESS ----------------------------------------------------------
create table if not exists public.skill_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  skill_slug text not null
    check (skill_slug in ('calligraphy', 'quranic-arabic', 'workout', 'culinary', 'painting-sketching')),
  module_id text not null,
  completed boolean not null default false,
  notes text,
  updated_at timestamptz not null default now(),
  unique (user_id, skill_slug, module_id)
);

create index if not exists idx_skill_progress_user_skill
  on public.skill_progress (user_id, skill_slug);

alter table public.skill_progress enable row level security;

drop policy if exists "Users can view own skill progress" on public.skill_progress;
create policy "Users can view own skill progress"
  on public.skill_progress for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own skill progress" on public.skill_progress;
create policy "Users can insert own skill progress"
  on public.skill_progress for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own skill progress" on public.skill_progress;
create policy "Users can update own skill progress"
  on public.skill_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own skill progress" on public.skill_progress;
create policy "Users can delete own skill progress"
  on public.skill_progress for delete
  using (auth.uid() = user_id);

-- 3. POSTS (PINS / NOTES / HYBRID) -------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('pin', 'note', 'hybrid')),
  title text not null,
  content text,
  image_url text,
  external_link text,
  skill_tag text
    check (skill_tag is null or skill_tag in ('calligraphy', 'quranic-arabic', 'workout', 'culinary', 'painting-sketching')),
  tags text[] not null default '{}',
  is_public boolean not null default true,
  likes_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_public_created
  on public.posts (is_public, created_at desc);

create index if not exists idx_posts_user_created
  on public.posts (user_id, created_at desc);

create index if not exists idx_posts_skill_tag
  on public.posts (skill_tag);

alter table public.posts enable row level security;

drop policy if exists "Public posts or owner posts are readable" on public.posts;
create policy "Public posts or owner posts are readable"
  on public.posts for select
  using (is_public = true or auth.uid() = user_id);

drop policy if exists "Authenticated users can create own posts" on public.posts;
create policy "Authenticated users can create own posts"
  on public.posts for insert
  with check (auth.uid() = user_id);

drop policy if exists "Owners can update own posts" on public.posts;
create policy "Owners can update own posts"
  on public.posts for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Owners can delete own posts" on public.posts;
create policy "Owners can delete own posts"
  on public.posts for delete
  using (auth.uid() = user_id);

-- 4. POST BOOKMARKS ----------------------------------------------------------
create table if not exists public.post_bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, post_id)
);

alter table public.post_bookmarks enable row level security;

drop policy if exists "Users can view own bookmarks" on public.post_bookmarks;
create policy "Users can view own bookmarks"
  on public.post_bookmarks for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create own bookmarks" on public.post_bookmarks;
create policy "Users can create own bookmarks"
  on public.post_bookmarks for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own bookmarks" on public.post_bookmarks;
create policy "Users can delete own bookmarks"
  on public.post_bookmarks for delete
  using (auth.uid() = user_id);

-- 5. POST LIKES --------------------------------------------------------------
create table if not exists public.post_likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, post_id)
);

alter table public.post_likes enable row level security;

drop policy if exists "Users can view own likes" on public.post_likes;
create policy "Users can view own likes"
  on public.post_likes for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own likes" on public.post_likes;
create policy "Users can insert own likes"
  on public.post_likes for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own likes" on public.post_likes;
create policy "Users can delete own likes"
  on public.post_likes for delete
  using (auth.uid() = user_id);

-- Keep posts.likes_count synced on insert/delete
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

-- 6. KEEP ALIVE (HEALTH PING TABLE) ------------------------------------------
create table if not exists public.keep_alive (
  id integer primary key default 1,
  last_ping timestamptz not null default now(),
  status text not null default 'ok'
);

insert into public.keep_alive (id, status)
values (1, 'ok')
on conflict (id) do nothing;

alter table public.keep_alive enable row level security;

drop policy if exists "Keep-alive readable for health checks" on public.keep_alive;
create policy "Keep-alive readable for health checks"
  on public.keep_alive for select
  using (true);

drop policy if exists "Keep-alive insertable for health pings" on public.keep_alive;
create policy "Keep-alive insertable for health pings"
  on public.keep_alive for insert
  with check (id = 1);

drop policy if exists "Keep-alive updatable for health pings" on public.keep_alive;
create policy "Keep-alive updatable for health pings"
  on public.keep_alive for update
  using (id = 1)
  with check (id = 1);

-- 7. PUBLIC STORAGE BUCKET: post-images --------------------------------------
insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read access for post-images" on storage.objects;
create policy "Public read access for post-images"
  on storage.objects for select
  using (bucket_id = 'post-images');

drop policy if exists "Authenticated users can upload to own post-images folder" on storage.objects;
create policy "Authenticated users can upload to own post-images folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'post-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "Authenticated users can delete own post-images" on storage.objects;
create policy "Authenticated users can delete own post-images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'post-images'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- 8. SELF-SERVICE ACCOUNT DELETION RPC ---------------------------------------
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;
