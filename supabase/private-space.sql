-- Online storage of the private space. Run this once in Supabase: SQL Editor > New query > paste > Run.
-- Running it again is safe: it keeps everything that is already stored.
--
-- Only encrypted text is stored here. The tables sit in a schema that the web API does not expose,
-- so the functions below are the only way in, and each one checks a token made from the password.
-- There is room for one space. The first browser that saves becomes the owner.
--
-- To start over with a new password (this deletes everything online):
--   delete from private_space.vault; delete from private_space.images; delete from private_space.days;

create schema if not exists private_space;
revoke all on schema private_space from public;

create table if not exists private_space.vault (
  id int primary key default 1 check (id = 1),
  version bigint not null,
  file jsonb not null,
  token_hash text not null,   -- hash of the token that may read and write
  copy_hash text not null,    -- hash of the code that may only read, for the copy on the owner's computer
  copied_at timestamptz
);
create table if not exists private_space.images (
  id text primary key,
  type text not null,
  iv text not null,
  data text not null
);
-- The space as it was at the start of each day, kept for 30 days in case something is deleted by mistake
create table if not exists private_space.days (day date primary key, file jsonb not null);

alter table private_space.vault enable row level security;
alter table private_space.images enable row level security;
alter table private_space.days enable row level security;
revoke all on all tables in schema private_space from public;

create or replace function private_space.hash(p_text text) returns text
language sql immutable set search_path = '' as $$
  select pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_text, 'UTF8')), 'hex')
$$;

create or replace function private_space.require_owner(p_token text) returns void
language plpgsql stable set search_path = '' as $$
begin
  if p_token is null or not exists (
    select 1 from private_space.vault where token_hash = private_space.hash(p_token)
  ) then
    raise sqlstate 'PT403' using message = 'wrong password';
  end if;
end $$;

create or replace function private_space.require_copy(p_code text) returns void
language plpgsql stable set search_path = '' as $$
begin
  if p_code is null or not exists (
    select 1 from private_space.vault where copy_hash = private_space.hash(p_code)
  ) then
    raise sqlstate 'PT403' using message = 'wrong code';
  end if;
end $$;

-- What a browser needs before it can turn the password into a token. Null while nothing is stored.
create or replace function public.space_info() returns jsonb
language sql stable security definer set search_path = '' as $$
  select pg_catalog.jsonb_build_object('version', version, 'salt', file->>'salt', 'iterations', (file->>'iterations')::int)
  from private_space.vault
$$;

create or replace function public.space_load(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private_space.require_owner(p_token);
  return (select pg_catalog.jsonb_build_object('version', version, 'file', file, 'copiedAt', copied_at) from private_space.vault);
end $$;

-- Saves only when nobody saved since p_version. Returns the new version, or null when the browser must merge first.
create or replace function public.space_save(p_token text, p_version bigint, p_file jsonb, p_copy_code text, p_new_token text default null)
returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_now bigint := (extract(epoch from pg_catalog.clock_timestamp()) * 1000)::bigint;
  v_token text := private_space.hash(coalesce(p_new_token, p_token));
  v_row private_space.vault;
begin
  if p_token is null or p_copy_code is null or pg_catalog.length(p_token) < 32 or pg_catalog.length(coalesce(p_new_token, p_token)) < 32 or pg_catalog.length(p_copy_code) < 32
     or p_file->>'salt' is null or p_file->>'data' is null or pg_catalog.pg_column_size(p_file) > 8000000 then
    raise sqlstate 'PT400' using message = 'not a private space';
  end if;

  insert into private_space.vault (version, file, token_hash, copy_hash)
  values (v_now, p_file, v_token, private_space.hash(p_copy_code))
  on conflict (id) do nothing;
  if found then return v_now; end if;

  select * into v_row from private_space.vault for update;
  perform private_space.require_owner(p_token);
  if v_row.version <> p_version then return null; end if;

  insert into private_space.days (day, file) values (current_date, v_row.file) on conflict (day) do nothing;
  delete from private_space.days where day < current_date - 30;

  v_now := greatest(v_now, v_row.version + 1);
  update private_space.vault
  set version = v_now, file = p_file, token_hash = v_token, copy_hash = private_space.hash(p_copy_code)
  where id = 1;
  return v_now;
end $$;

-- The iv changes whenever a picture is encrypted again, so a browser can tell that its version is newer
create or replace function public.space_image_list(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private_space.require_owner(p_token);
  return (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', id, 'iv', iv)), '[]'::jsonb) from private_space.images);
end $$;

create or replace function public.space_image_put(p_token text, p_id text, p_type text, p_iv text, p_data text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private_space.require_owner(p_token);
  if pg_catalog.length(p_id) > 64 or pg_catalog.length(p_data) > 12000000 then
    raise sqlstate 'PT413' using message = 'picture too large';
  end if;
  insert into private_space.images (id, type, iv, data) values (p_id, p_type, p_iv, p_data)
  on conflict (id) do update set type = excluded.type, iv = excluded.iv, data = excluded.data;
end $$;

create or replace function public.space_image_get(p_token text, p_id text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private_space.require_owner(p_token);
  return (select pg_catalog.to_jsonb(i) from private_space.images i where i.id = p_id);
end $$;

-- For the copy on the owner's computer: still encrypted, and this code can never change anything
create or replace function public.space_copy(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private_space.require_copy(p_code);
  return (
    select pg_catalog.jsonb_build_object('version', v.version, 'file', v.file, 'images',
      (select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', i.id, 'iv', i.iv)), '[]'::jsonb) from private_space.images i))
    from private_space.vault v
  );
end $$;

create or replace function public.space_copy_image(p_code text, p_id text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private_space.require_copy(p_code);
  return (select pg_catalog.to_jsonb(i) from private_space.images i where i.id = p_id);
end $$;

-- Called once a copy is safely on disk, so the site can show when that last happened
create or replace function public.space_copy_done(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private_space.require_copy(p_code);
  update private_space.vault set copied_at = pg_catalog.now() where id = 1;
end $$;

grant execute on function
  public.space_info(), public.space_load(text), public.space_save(text, bigint, jsonb, text, text),
  public.space_image_list(text), public.space_image_put(text, text, text, text, text), public.space_image_get(text, text),
  public.space_copy(text), public.space_copy_image(text, text), public.space_copy_done(text)
to anon;

notify pgrst, 'reload schema';
