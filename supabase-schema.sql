-- =====================================================================
-- Kenangan - skema Supabase
-- Jalankan seluruh isi file ini di Supabase: SQL Editor > New query > Run
-- Aman dijalankan ulang (idempotent).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null default '',
  avatar_url  text,
  created_at  timestamptz not null default now()
);

create table if not exists public.couple_spaces (
  id           uuid primary key default gen_random_uuid(),
  name         text not null default 'Kita berdua',
  invite_code  text not null unique,
  anniversary  date,
  created_by   uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);

create table if not exists public.space_members (
  space_id   uuid not null references public.couple_spaces(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  role       text not null default 'member' check (role in ('owner', 'member')),
  joined_at  timestamptz not null default now(),
  primary key (space_id, user_id)
);
-- satu pengguna hanya boleh berada di satu ruang
create unique index if not exists space_members_one_space_per_user
  on public.space_members (user_id);

create table if not exists public.lists (
  id           uuid primary key default gen_random_uuid(),
  space_id     uuid not null references public.couple_spaces(id) on delete cascade,
  name         text not null,
  description  text,
  category     text not null default 'Lainnya'
               check (category in ('Kuliner','Perjalanan','Ide kencan','Hiburan','Lainnya')),
  visibility   text not null default 'bersama' check (visibility in ('pribadi','bersama')),
  share_with   text not null default 'pasangan' check (share_with in ('pasangan','teman','semua')),
  created_by   uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at   timestamptz not null default now()
);
create index if not exists lists_space_idx on public.lists (space_id);

create table if not exists public.memories (
  id             uuid primary key default gen_random_uuid(),
  space_id       uuid not null references public.couple_spaces(id) on delete cascade,
  list_id        uuid references public.lists(id) on delete set null,
  title          text not null,
  location_name  text,
  city           text,
  story          text,
  about          text,
  category       text not null default 'Lainnya'
                 check (category in ('Kuliner','Perjalanan','Ide kencan','Hiburan','Lainnya')),
  visibility     text not null default 'bersama' check (visibility in ('pribadi','bersama')),
  visited        boolean not null default false,
  memory_date    date,
  created_by     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists memories_space_idx on public.memories (space_id, memory_date desc);
create index if not exists memories_list_idx  on public.memories (list_id);

create table if not exists public.memory_photos (
  id            uuid primary key default gen_random_uuid(),
  memory_id     uuid not null references public.memories(id) on delete cascade,
  space_id      uuid not null references public.couple_spaces(id) on delete cascade,
  storage_path  text not null,
  created_by    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at    timestamptz not null default now()
);
create index if not exists memory_photos_memory_idx on public.memory_photos (memory_id);
create index if not exists memory_photos_space_idx  on public.memory_photos (space_id);

-- ---------------------------------------------------------------------
-- 2. FUNGSI & TRIGGER
-- ---------------------------------------------------------------------
-- Cek keanggotaan ruang (security definer agar tidak rekursif di RLS)
create or replace function public.is_space_member(sid uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.space_members
    where space_id = sid and user_id = auth.uid()
  );
$$;

-- Profil otomatis saat user mendaftar
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Isi profil untuk user yang sudah terdaftar sebelum skema ini dijalankan
insert into public.profiles (id, full_name)
select u.id, coalesce(nullif(trim(u.raw_user_meta_data->>'full_name'), ''), split_part(u.email, '@', 1))
from auth.users u
on conflict (id) do nothing;

-- updated_at otomatis
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists memories_set_updated_at on public.memories;
create trigger memories_set_updated_at
  before update on public.memories
  for each row execute function public.set_updated_at();

-- Maksimal 50 foto per kenangan
create or replace function public.enforce_photo_limit()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.memory_photos where memory_id = new.memory_id) >= 50 then
    raise exception 'batas_foto';
  end if;
  return new;
end;
$$;

drop trigger if exists memory_photos_limit on public.memory_photos;
create trigger memory_photos_limit
  before insert on public.memory_photos
  for each row execute function public.enforce_photo_limit();

-- Kode undangan 6 karakter (tanpa huruf/angka yang mirip: 0 O 1 I)
create or replace function public.gen_invite_code()
returns text
language plpgsql
as $$
declare
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code  text;
  i     int;
begin
  loop
    code := '';
    for i in 1..6 loop
      code := code || substr(chars, 1 + floor(random() * length(chars))::int, 1);
    end loop;
    exit when not exists (select 1 from public.couple_spaces where invite_code = code);
  end loop;
  return code;
end;
$$;

-- Buat ruang baru + jadikan pembuatnya anggota (owner)
create or replace function public.create_space(p_name text default 'Kita berdua')
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id  uuid;
begin
  if v_uid is null then raise exception 'belum_login'; end if;
  if exists (select 1 from public.space_members where user_id = v_uid) then
    raise exception 'sudah_punya_ruang';
  end if;

  insert into public.couple_spaces (name, invite_code, created_by)
  values (coalesce(nullif(trim(p_name), ''), 'Kita berdua'), public.gen_invite_code(), v_uid)
  returning id into v_id;

  insert into public.space_members (space_id, user_id, role) values (v_id, v_uid, 'owner');
  return v_id;
end;
$$;

-- Gabung ke ruang pasangan lewat kode undangan
create or replace function public.join_space(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id  uuid;
begin
  if v_uid is null then raise exception 'belum_login'; end if;
  if exists (select 1 from public.space_members where user_id = v_uid) then
    raise exception 'sudah_punya_ruang';
  end if;

  select id into v_id from public.couple_spaces
  where invite_code = upper(trim(p_code));
  if v_id is null then raise exception 'kode_tidak_ditemukan'; end if;

  if (select count(*) from public.space_members where space_id = v_id) >= 2 then
    raise exception 'ruang_penuh';
  end if;

  insert into public.space_members (space_id, user_id, role) values (v_id, v_uid, 'member');
  return v_id;
end;
$$;

revoke all on function public.create_space(text) from public, anon;
revoke all on function public.join_space(text)   from public, anon;
grant execute on function public.create_space(text) to authenticated;
grant execute on function public.join_space(text)   to authenticated;

-- ---------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles       enable row level security;
alter table public.couple_spaces  enable row level security;
alter table public.space_members  enable row level security;
alter table public.lists          enable row level security;
alter table public.memories       enable row level security;
alter table public.memory_photos  enable row level security;

-- profiles
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select to authenticated
using (
  id = auth.uid()
  or exists (
    select 1 from public.space_members a
    join public.space_members b on a.space_id = b.space_id
    where a.user_id = auth.uid() and b.user_id = profiles.id
  )
);
drop policy if exists "profiles_insert" on public.profiles;
create policy "profiles_insert" on public.profiles for insert to authenticated
with check (id = auth.uid());
drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles for update to authenticated
using (id = auth.uid()) with check (id = auth.uid());

-- couple_spaces (pembuatan lewat fungsi create_space)
drop policy if exists "spaces_select" on public.couple_spaces;
create policy "spaces_select" on public.couple_spaces for select to authenticated
using (public.is_space_member(id));
drop policy if exists "spaces_update" on public.couple_spaces;
create policy "spaces_update" on public.couple_spaces for update to authenticated
using (public.is_space_member(id)) with check (public.is_space_member(id));

-- space_members (gabung lewat fungsi join_space)
drop policy if exists "members_select" on public.space_members;
create policy "members_select" on public.space_members for select to authenticated
using (public.is_space_member(space_id));
drop policy if exists "members_delete_self" on public.space_members;
create policy "members_delete_self" on public.space_members for delete to authenticated
using (user_id = auth.uid());

-- lists
drop policy if exists "lists_select" on public.lists;
create policy "lists_select" on public.lists for select to authenticated
using (public.is_space_member(space_id) and (visibility = 'bersama' or created_by = auth.uid()));
drop policy if exists "lists_insert" on public.lists;
create policy "lists_insert" on public.lists for insert to authenticated
with check (public.is_space_member(space_id) and created_by = auth.uid());
drop policy if exists "lists_update" on public.lists;
create policy "lists_update" on public.lists for update to authenticated
using (public.is_space_member(space_id) and (visibility = 'bersama' or created_by = auth.uid()))
with check (public.is_space_member(space_id));
drop policy if exists "lists_delete" on public.lists;
create policy "lists_delete" on public.lists for delete to authenticated
using (created_by = auth.uid());

-- memories
drop policy if exists "memories_select" on public.memories;
create policy "memories_select" on public.memories for select to authenticated
using (public.is_space_member(space_id) and (visibility = 'bersama' or created_by = auth.uid()));
drop policy if exists "memories_insert" on public.memories;
create policy "memories_insert" on public.memories for insert to authenticated
with check (public.is_space_member(space_id) and created_by = auth.uid());
drop policy if exists "memories_update" on public.memories;
create policy "memories_update" on public.memories for update to authenticated
using (public.is_space_member(space_id) and (visibility = 'bersama' or created_by = auth.uid()))
with check (public.is_space_member(space_id));
drop policy if exists "memories_delete" on public.memories;
create policy "memories_delete" on public.memories for delete to authenticated
using (created_by = auth.uid());

-- memory_photos (ikut aturan visibilitas kenangan induknya)
drop policy if exists "photos_select" on public.memory_photos;
create policy "photos_select" on public.memory_photos for select to authenticated
using (
  public.is_space_member(space_id)
  and exists (select 1 from public.memories m where m.id = memory_id)
);
drop policy if exists "photos_insert" on public.memory_photos;
create policy "photos_insert" on public.memory_photos for insert to authenticated
with check (
  public.is_space_member(space_id)
  and created_by = auth.uid()
  and exists (select 1 from public.memories m where m.id = memory_id and m.space_id = memory_photos.space_id)
);
drop policy if exists "photos_delete" on public.memory_photos;
create policy "photos_delete" on public.memory_photos for delete to authenticated
using (
  created_by = auth.uid()
  or exists (select 1 from public.memories m where m.id = memory_id and m.created_by = auth.uid())
);

-- ---------------------------------------------------------------------
-- 4. STORAGE (bucket privat "memories", path: {space_id}/{memory_id}/{file}.jpg)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('memories', 'memories', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "memories_storage_select" on storage.objects;
create policy "memories_storage_select" on storage.objects for select to authenticated
using (
  bucket_id = 'memories'
  and exists (
    select 1 from public.space_members sm
    where sm.user_id = auth.uid() and sm.space_id::text = (storage.foldername(name))[1]
  )
);

drop policy if exists "memories_storage_insert" on storage.objects;
create policy "memories_storage_insert" on storage.objects for insert to authenticated
with check (
  bucket_id = 'memories'
  and exists (
    select 1 from public.space_members sm
    where sm.user_id = auth.uid() and sm.space_id::text = (storage.foldername(name))[1]
  )
);

drop policy if exists "memories_storage_delete" on storage.objects;
create policy "memories_storage_delete" on storage.objects for delete to authenticated
using (
  bucket_id = 'memories'
  and exists (
    select 1 from public.space_members sm
    where sm.user_id = auth.uid() and sm.space_id::text = (storage.foldername(name))[1]
  )
);

-- ---------------------------------------------------------------------
-- 5. REALTIME
-- ---------------------------------------------------------------------
alter table public.lists          replica identity full;
alter table public.memories       replica identity full;
alter table public.memory_photos  replica identity full;
alter table public.space_members  replica identity full;

do $$
begin
  begin alter publication supabase_realtime add table public.lists;          exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.memories;       exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.memory_photos;  exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.space_members;  exception when duplicate_object then null; end;
end $$;

-- ---------------------------------------------------------------------
-- 6. PEMBARUAN 1 (cari kode ruang + pindah ruang)
-- ---------------------------------------------------------------------

-- Cari ruang lewat kode (hanya info singkat, untuk pratinjau sebelum gabung)
create or replace function public.lookup_space(p_code text)
returns table (r_id uuid, r_name text, r_members int, r_owner text)
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'belum_login'; end if;
  return query
  select cs.id,
         cs.name,
         (select count(*)::int from public.space_members sm where sm.space_id = cs.id),
         coalesce((select p.full_name from public.profiles p where p.id = cs.created_by), '')
  from public.couple_spaces cs
  where cs.invite_code = upper(trim(p_code));
end;
$$;

-- Keluar dari ruang sekarang lalu gabung ke ruang lain (maks 2 anggota per ruang).
-- Ruang lama otomatis dihapus HANYA jika tidak punya anggota lagi dan benar-benar kosong.
create or replace function public.switch_space(p_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid     uuid := auth.uid();
  v_target  uuid;
  v_old     uuid;
  v_left    int;
begin
  if v_uid is null then raise exception 'belum_login'; end if;

  select id into v_target from public.couple_spaces where invite_code = upper(trim(p_code));
  if v_target is null then raise exception 'kode_tidak_ditemukan'; end if;

  select space_id into v_old from public.space_members where user_id = v_uid limit 1;
  if v_old = v_target then raise exception 'sudah_di_ruang_ini'; end if;

  if (select count(*) from public.space_members where space_id = v_target) >= 2 then
    raise exception 'ruang_penuh';
  end if;

  if v_old is not null then
    delete from public.space_members where space_id = v_old and user_id = v_uid;
    select count(*) into v_left from public.space_members where space_id = v_old;
    if v_left = 0
       and not exists (select 1 from public.memories where space_id = v_old)
       and not exists (select 1 from public.lists    where space_id = v_old) then
      delete from public.couple_spaces where id = v_old;
    end if;
  end if;

  insert into public.space_members (space_id, user_id, role) values (v_target, v_uid, 'member');
  return v_target;
end;
$$;

revoke all on function public.lookup_space(text) from public, anon;
revoke all on function public.switch_space(text) from public, anon;
grant execute on function public.lookup_space(text) to authenticated;
grant execute on function public.switch_space(text) to authenticated;
