-- =====================================================================
-- Kenangan - pembaruan 1: cari kode ruang + pindah ruang
-- Jalankan di Supabase: SQL Editor > New query > tempel > Run
-- =====================================================================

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
