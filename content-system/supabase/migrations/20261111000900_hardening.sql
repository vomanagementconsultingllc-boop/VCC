-- Hardening after a security review.
--
-- The app's own upload code names every file "{uuid}.{video extension}" and
-- every review still "{same uuid}-f{1-6}.jpg". Until now the database only
-- checked that a path STARTED with the right client folder, so a client who
-- talked to the database directly (skipping the app) could record a path
-- with ".." in it, an endless list of frames, or a file with any extension.
-- The server later reads frame paths with the secret key, so the rule has to
-- live here, not only in the app.

-- ---------------------------------------------------------------------------
-- File names
-- ---------------------------------------------------------------------------
create function private.is_video_file_name(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(mp4|mov|m4v|webm|avi|mkv|3gp)$'
$$;

create function private.is_frame_file_name(p text) returns boolean
language sql immutable set search_path = '' as $$
  select p ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-f[1-6]\.jpg$'
$$;

-- ---------------------------------------------------------------------------
-- Footage: footage/{client}/{script}/{shot}/{uuid}.{ext}
-- ---------------------------------------------------------------------------
create or replace function private.client_can_upload_path(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  parts text[] := string_to_array(p_name, '/');
begin
  if array_length(parts, 1) is distinct from 4 then
    return false;
  end if;
  if not private.is_uuid(parts[1]) or not private.is_uuid(parts[2]) or not private.is_uuid(parts[3])
     or not private.is_video_file_name(parts[4]) then
    return false;
  end if;
  return exists (
    select 1
    from public.shots sh
    join public.scripts s on s.id = sh.script_id
    where sh.id = parts[3]::uuid
      and s.id = parts[2]::uuid
      and s.client_id = parts[1]::uuid
      and s.client_id = (select private.user_client_id())
      and s.stage = 'awaiting_footage'
  );
end
$$;

create or replace function private.footage_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_prefix text := new.client_id::text || '/' || new.script_id::text || '/' || new.shot_id::text || '/';
begin
  select s.shot_number into new.shot_number
  from public.shots s
  where s.id = new.shot_id and s.script_id = new.script_id;
  if not found then
    raise exception 'that shot does not belong to this script' using errcode = '23514';
  end if;

  if left(new.storage_path, length(v_prefix)) <> v_prefix
     or not private.is_video_file_name(substr(new.storage_path, length(v_prefix) + 1)) then
    raise exception 'footage path does not match its client, script and shot' using errcode = '23514';
  end if;

  -- An uploader who is not staff records the upload and nothing else: the
  -- check result is decided by the server, and the file must really exist.
  if (select auth.uid()) is not null and not (select private.is_staff()) then
    new.uploaded_by := (select auth.uid());
    new.uploaded_at := now();
    new.check_status := 'pending';
    new.flags := '{}';
    new.checked_at := null;
    new.duration_seconds := null;
    new.width := null;
    new.height := null;
    new.has_audio := null;
    new.superseded := false;
    if not exists (select 1 from storage.objects o where o.bucket_id = 'footage' and o.name = new.storage_path) then
      raise exception 'the file has not finished uploading' using errcode = '23514';
    end if;
  end if;
  return new;
end
$$;

-- ---------------------------------------------------------------------------
-- B-roll: broll/{client}/{request}/{uuid}.{ext} plus up to six stills,
-- broll/{client}/{request}/{same uuid}-f{1-6}.jpg
-- ---------------------------------------------------------------------------
create or replace function private.client_can_upload_broll_path(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  parts text[] := string_to_array(p_name, '/');
begin
  if array_length(parts, 1) is distinct from 3 or not private.is_uuid(parts[1]) or not private.is_uuid(parts[2]) then
    return false;
  end if;
  if not private.is_video_file_name(parts[3]) and not private.is_frame_file_name(parts[3]) then
    return false;
  end if;
  return parts[1]::uuid = (select private.user_client_id())
     and private.client_can_submit_broll(parts[2]::uuid);
end
$$;

create or replace function private.broll_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_prefix text := new.client_id::text || '/' || new.request_id::text || '/';
  v_file text := substr(new.storage_path, length(v_prefix) + 1);
  f text;
begin
  if left(new.storage_path, length(v_prefix)) <> v_prefix or not private.is_video_file_name(v_file) then
    raise exception 'b-roll path does not match its client and request' using errcode = '23514';
  end if;
  if cardinality(new.frame_paths) > 6 then
    raise exception 'too many review frames' using errcode = '23514';
  end if;
  foreach f in array new.frame_paths loop
    -- A frame sits next to its clip and carries the clip's own id.
    if f is null
       or left(f, length(v_prefix) + 36) <> v_prefix || left(v_file, 36)
       or not private.is_frame_file_name(substr(f, length(v_prefix) + 1)) then
      raise exception 'frame path does not match its client and request' using errcode = '23514';
    end if;
  end loop;

  -- The uploader records the upload and nothing else.
  if (select auth.uid()) is not null and not (select private.is_staff()) then
    new.uploaded_by := (select auth.uid());
    new.uploaded_at := now();
    new.check_status := 'pending';
    new.flags := '{}';
    new.feedback := '';
    new.reviewed_by := '';
    new.checked_at := null;
    new.duration_seconds := null;
    new.width := null;
    new.height := null;
    new.superseded := false;
    if not exists (select 1 from storage.objects o where o.bucket_id = 'broll' and o.name = new.storage_path) then
      raise exception 'the file has not finished uploading' using errcode = '23514';
    end if;
  end if;
  return new;
end
$$;

-- ---------------------------------------------------------------------------
-- Audit log: clients and editors may only record that they opened a file.
-- Everything else in the log is written by triggers or by staff, so nobody
-- outside the team can plant a made-up entry ("exported", "deleted", ...).
-- ---------------------------------------------------------------------------
create or replace function public.log_event(p_client_id uuid, p_table text, p_record_id text, p_action text, p_details jsonb default '{}'::jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_role public.app_role := (select private.user_role());
  v_details jsonb := coalesce(p_details, '{}'::jsonb);
begin
  if (select auth.uid()) is null or v_role is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if v_role = 'client' and p_client_id is distinct from (select private.user_client_id()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if v_role = 'editor' and not exists (
       select 1 from public.edit_jobs j where j.client_id = p_client_id and j.editor_id = (select auth.uid())) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if v_role in ('client', 'editor') then
    if p_action not in ('view_link', 'download_link', 'cut_view_link', 'cut_alt_view_link')
       or p_table not in ('footage_uploads', 'broll_submissions', 'deliverables', 'edit_jobs')
       or not private.is_uuid(coalesce(p_record_id, '')) then
      raise exception 'not allowed' using errcode = '42501';
    end if;
    if v_details is distinct from '{"via": "access_key"}'::jsonb then
      v_details := '{}'::jsonb;
    end if;
  end if;
  insert into public.audit_log (actor_id, actor_role, client_id, table_name, record_id, action, details)
  values ((select auth.uid()), v_role::text, p_client_id, p_table, p_record_id, p_action, v_details);
end
$$;

-- Only the two new helpers need grants: replacing a function keeps the
-- permissions it already had. (A blanket grant here would hand back the
-- notification helpers that an earlier migration took away on purpose.)
revoke all on function private.is_video_file_name(text) from anon, public;
revoke all on function private.is_frame_file_name(text) from anon, public;
grant execute on function private.is_video_file_name(text) to authenticated, service_role;
grant execute on function private.is_frame_file_name(text) to authenticated, service_role;
