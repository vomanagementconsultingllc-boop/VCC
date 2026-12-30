-- Inspiration picker.
--
-- The team sends a client a handful of researched videos. The client sees a
-- grid of thumbnails, watches each one inside the app, and taps "Add inspo"
-- on the ones they want a version of. Adding one starts a script for the team
-- to write; the client never leaves the app to do any of it.
--
-- research_items is not client data and stays staff-only. What a client may
-- see is a COPY of the few public facts about one video (link, creator,
-- caption, thumbnail), stored in a row that carries their client_id.

alter table public.research_items add column thumb_path text;

create table public.client_inspos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  research_item_id uuid references public.research_items (id) on delete set null,
  source_url text not null check (source_url ~ '^https://'),
  platform text not null check (platform in ('tiktok', 'instagram', 'youtube', 'other')),
  creator_handle text not null default '',
  caption text not null default '',
  hook_text text not null default '',
  -- Object name in the private "inspo-thumbs" bucket, or null for no picture.
  thumb_path text,
  status text not null default 'suggested' check (status in ('suggested', 'added', 'passed')),
  script_id uuid,
  sent_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  unique (client_id, source_url),
  foreign key (script_id, client_id) references public.scripts (id, client_id) on delete set null (script_id)
);
create index client_inspos_client_idx on public.client_inspos (client_id, status, created_at desc);
create index client_inspos_thumb_idx on public.client_inspos (thumb_path) where thumb_path is not null;

create trigger client_inspos_audit after insert or update or delete on public.client_inspos
  for each row execute function private.audit_row();

alter table public.client_inspos enable row level security;

create policy client_inspos_staff_all on public.client_inspos for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));
-- Clients read their own rows. They have no write policy: the two functions
-- below are the only way a client can change one.
create policy client_inspos_client_select on public.client_inspos for select to authenticated
  using (client_id = (select private.user_client_id()));

revoke all on public.client_inspos from anon;
grant select, insert, update, delete on public.client_inspos to authenticated;
grant all on public.client_inspos to service_role;

-- ---------------------------------------------------------------------------
-- Client actions
-- ---------------------------------------------------------------------------

-- "Add inspo": the client wants a video like this one. Starts a script in the
-- research stage (not visible to the client until the team sends it) and
-- tells the team. Calling it twice returns the same script.
create function public.client_add_inspo(p_inspo_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  i public.client_inspos%rowtype;
  v_format public.video_format;
  v_script uuid;
  v_title text;
begin
  select * into i from public.client_inspos where id = p_inspo_id for update;
  if not found
     or (select private.user_role()) is distinct from 'client'
     or i.client_id is distinct from (select private.user_client_id()) then
    raise exception 'inspiration not found' using errcode = '42501';
  end if;
  if i.status = 'added' and i.script_id is not null then
    return i.script_id;
  end if;

  select r.format_label into v_format from public.research_items r where r.id = i.research_item_id;
  v_title := left(coalesce(nullif(btrim(i.hook_text), ''), nullif(btrim(i.caption), ''), 'Video from your inspiration'), 80);

  insert into public.scripts (client_id, title, hook, format, stage, inspo_url, week_of)
  values (i.client_id, v_title, i.hook_text, coalesce(v_format, 'talking_head'), 'research', i.source_url,
          date_trunc('week', now())::date)
  returning id into v_script;
  update public.script_internal set source_research_item_id = i.research_item_id where script_id = v_script;

  update public.client_inspos set status = 'added', script_id = v_script, decided_at = now() where id = i.id;

  perform private.notify_team(i.client_id, 'inspo_added',
    private.client_label(i.client_id) || ' picked an inspiration',
    'They want their own version of a video' ||
      case when i.creator_handle <> '' then ' from @' || i.creator_handle else '' end ||
      '. Write it, then send it to them.',
    '/team/scripts/' || v_script);
  return v_script;
end
$$;

-- "Not for me": hides the video from the client's list.
create function public.client_pass_inspo(p_inspo_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  i public.client_inspos%rowtype;
begin
  select * into i from public.client_inspos where id = p_inspo_id for update;
  if not found
     or (select private.user_role()) is distinct from 'client'
     or i.client_id is distinct from (select private.user_client_id()) then
    raise exception 'inspiration not found' using errcode = '42501';
  end if;
  if i.status = 'suggested' then
    update public.client_inspos set status = 'passed', decided_at = now() where id = i.id;
  end if;
end
$$;

-- One "new videos to pick from" message per batch the team sends, however
-- many videos are in it. Staff only.
create function public.announce_inspos(p_client_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce((select private.is_staff()), false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  perform private.notify_client(p_client_id, 'inspos_ready', 'New videos to pick from',
    'We found videos that are working for people like you. Watch them and tap Add inspo on the ones you want your own version of.',
    '/portal');
end
$$;

revoke all on function public.client_add_inspo(uuid) from anon, public;
revoke all on function public.client_pass_inspo(uuid) from anon, public;
revoke all on function public.announce_inspos(uuid) from anon, public;
grant execute on function public.client_add_inspo(uuid) to authenticated, service_role;
grant execute on function public.client_pass_inspo(uuid) to authenticated, service_role;
grant execute on function public.announce_inspos(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Thumbnails. Pictures of public videos, kept in a private bucket so the app
-- never depends on a platform's expiring image links. One picture per
-- research video, shared by every client it is sent to.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('inspo-thumbs', 'inspo-thumbs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false;

create policy inspo_thumbs_staff_all on storage.objects for all to authenticated
  using (bucket_id = 'inspo-thumbs' and (select private.is_staff()))
  with check (bucket_id = 'inspo-thumbs' and (select private.is_staff()));
-- A client may read a picture only while one of their own inspos points at it.
create policy inspo_thumbs_client_select on storage.objects for select to authenticated
  using (
    bucket_id = 'inspo-thumbs'
    and exists (
      select 1 from public.client_inspos i
      where i.client_id = (select private.user_client_id()) and i.thumb_path = objects.name
    )
  );
