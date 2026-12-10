-- Research and scripting become two separate steps, and every client gets a
-- b-roll library during onboarding.
--
--   Research : the researcher breaks an inspiration video down ONCE (why it
--              works, how it is built, how it is filmed, how it is edited)
--              and the answer is saved on the research item.
--   Script   : written from that saved breakdown, so nothing is analysed
--              twice. The same draft also writes the editor's notes, which
--              stay on the team-only side of the script.
--   Library  : a standard list of all-purpose b-roll each client films once,
--              so any later video (storytelling especially) can cut to it.

-- ---------------------------------------------------------------------------
-- Research: the saved breakdown. Niche-level only; no client data.
-- ---------------------------------------------------------------------------
alter table public.research_items
  add column why_it_works text not null default '',
  add column structure_notes text not null default '',
  add column filming_notes text not null default '',
  add column editing_notes text not null default '',
  add column analyzed_at timestamptz;

-- ---------------------------------------------------------------------------
-- B-roll library
-- ---------------------------------------------------------------------------
alter table public.broll_requests add column library boolean not null default false;
create index broll_requests_library_idx on public.broll_requests (client_id) where library;

-- The library arrives as one list during onboarding, where the client is
-- shown it straight away, so it does not send a notification per item.
create or replace function private.broll_requests_notify() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.library then
    return new;
  end if;
  perform private.notify_client(new.client_id, 'broll_added', 'New b-roll to film',
    'We have added to your b-roll list: "' || new.title || '". It says what to film and how.', '/portal/broll');
  return new;
end
$$;

-- The standard list. Only ever added once per client; the team can then
-- edit, add to or remove from it like any other b-roll request.
create function private.seed_broll_library(p_client uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.broll_requests r where r.client_id = p_client and r.library) then
    return;
  end if;
  insert into public.broll_requests (client_id, library, sort_order, title, instructions, orientation, min_duration_seconds, created_by)
  select p_client, true, t.n, t.title, t.instructions, 'portrait', t.secs, null
  from (values
    (1, 'Working on your laptop',
        'Sit where you really work: kitchen table, desk, counter. Prop the phone a few steps away at chest height so we see you and the laptop from the side. Type, scroll and read as you normally would. Do not look at the camera.', 10),
    (2, 'Hands at work, close up',
        'Fill the frame with just your hands doing the thing you do all day: typing, writing, using your tools, packing an order. Hold the phone steady or rest it on something. Move slowly.', 8),
    (3, 'Stressed and stuck',
        'Same seat as your laptop shot. Act out a bad moment: stare at the screen, rub your forehead, sigh, lean back. Overdo it a little, it reads better on camera. No talking.', 8),
    (4, 'Relieved and happy',
        'Same seat again. This is the good moment: read something on the screen, smile, lean back, maybe a small fist pump. No talking.', 8),
    (5, 'On your phone',
        'Stand or sit somewhere with good light from a window. Scroll, type a message, then take a short pretend call. Have someone film you from the side, or prop the phone you film with.', 10),
    (6, 'Walking in',
        'Prop the phone inside, facing the door of your workplace or home office. Walk in, put your things down and get started. Then do it once more filmed from behind as you walk up to the door.', 8),
    (7, 'Walking outside',
        'Somewhere near where you work. Prop the phone or have someone hold it. Walk towards the camera and past it without looking at it, then film the same walk from behind.', 10),
    (8, 'Making a coffee',
        'Your real morning routine: pour, stir, take the first sip, carry the cup to where you work. Film the hands close up and then one wider shot of you.', 8),
    (9, 'Talking with someone',
        'You with a customer, a client or someone on your team, talking naturally. We will not use the sound, so say anything. Film from the side so we see both of you. Ask them first if they are happy to be on camera.', 10),
    (10, 'Your space',
        'Stand in the corner of the room where you work and turn very slowly from one side to the other, like a slow look around. Tidy first, and keep anything private out of shot.', 10),
    (11, 'Looking at the camera',
        'Prop the phone at eye level, the way you film your talking videos. Look into the lens, nod, smile, raise your eyebrows, shake your head. No talking. We cut to these between lines.', 10),
    (12, 'Your product or finished work',
        'The thing you make or the result you get for people, close up. Put it near a window, move the phone slowly around it, then film your hands picking it up or using it.', 8)
  ) as t (n, title, instructions, secs);
end
$$;

-- Answering the questionnaire now also sets up the client's library.
create or replace function public.submit_intake(p_answers jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_client uuid := (select private.user_client_id());
  v_tags text[];
begin
  if v_client is null or (select private.user_role()) is distinct from 'client' then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or length(p_answers::text) > 60000 then
    raise exception 'Those answers could not be saved.' using errcode = '23514';
  end if;

  insert into public.client_intake (client_id, answers, completed_at)
  values (v_client, p_answers, now())
  on conflict (client_id) do update set answers = excluded.answers, completed_at = coalesce(public.client_intake.completed_at, now());

  if jsonb_typeof(p_answers -> 'niche_keywords') = 'array' then
    select coalesce(array_agg(distinct tag), '{}') into v_tags
    from (
      select lower(btrim(value)) as tag
      from jsonb_array_elements_text(p_answers -> 'niche_keywords')
      limit 12
    ) t
    where tag <> '' and length(tag) <= 60;
    update public.clients set niche_tags = v_tags
     where id = v_client and niche_tags = '{}' and cardinality(v_tags) > 0;
  end if;

  perform private.seed_broll_library(v_client);

  perform private.notify_team(v_client, 'intake_completed', 'Intake answers in: ' || private.client_label(v_client),
    'The client has filled in their questionnaire, including where they can film.', '/team/clients/' || v_client);
end
$$;

-- Internal helper: nobody calls it directly.
revoke all on function private.seed_broll_library(uuid) from anon, public, authenticated;
grant execute on function private.seed_broll_library(uuid) to service_role;

-- ---------------------------------------------------------------------------
-- Each client's look. The inspiration decides the FORMAT of a video (layout,
-- pacing, cuts, how captions behave); this decides what never changes from
-- one of the client's videos to the next (fonts, colours, graphics) and what
-- the editor must never do, whatever the inspiration does.
-- Team only. The editor cannot read client tables, so a copy travels on the
-- edit job.
-- ---------------------------------------------------------------------------
create table public.client_edit_kits (
  client_id uuid primary key references public.clients (id) on delete cascade,
  fonts text not null default '',
  colors text not null default '',
  graphics text not null default '',
  hard_nevers text not null default '',
  preferences text not null default '',
  good_references text not null default '',
  bad_references text not null default '',
  updated_at timestamptz not null default now()
);

create trigger client_edit_kits_touch before update on public.client_edit_kits
  for each row execute function private.touch_updated_at();
create trigger client_edit_kits_audit after insert or update or delete on public.client_edit_kits
  for each row execute function private.audit_row();

alter table public.client_edit_kits enable row level security;
create policy client_edit_kits_staff_all on public.client_edit_kits for all to authenticated
  using ((select private.is_staff())) with check ((select private.is_staff()));

revoke all on public.client_edit_kits from anon;
grant select, insert, update, delete on public.client_edit_kits to authenticated;
grant all on public.client_edit_kits to service_role;

alter table public.edit_jobs add column house_kit text not null default '';

create function private.edit_kit_text(p_client uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(btrim(concat_ws(E'\n\n',
    nullif('NEVER, whatever the inspiration does:' || E'\n' || btrim(k.hard_nevers), 'NEVER, whatever the inspiration does:' || E'\n'),
    nullif('Fonts: ' || btrim(k.fonts), 'Fonts: '),
    nullif('Colours: ' || btrim(k.colors), 'Colours: '),
    nullif('Graphics: ' || btrim(k.graphics), 'Graphics: '),
    nullif('Preferences (the inspiration wins if they clash):' || E'\n' || btrim(k.preferences), 'Preferences (the inspiration wins if they clash):' || E'\n'),
    nullif('Videos they like:' || E'\n' || btrim(k.good_references), 'Videos they like:' || E'\n'),
    nullif('Videos they do not want to look like:' || E'\n' || btrim(k.bad_references), 'Videos they do not want to look like:' || E'\n')
  )), '')
  from public.client_edit_kits k where k.client_id = p_client
$$;

create or replace function public.create_edit_job(p_script_id uuid, p_editor_id uuid, p_due_date date)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  s public.scripts%rowtype;
  v_job uuid;
begin
  if not (select private.is_staff()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select * into s from public.scripts where id = p_script_id for update;
  if not found then
    raise exception 'script not found' using errcode = '42501';
  end if;
  if s.stage <> 'footage_received' then
    raise exception 'An edit job can be created once all the footage is in and checked.' using errcode = '23514';
  end if;

  insert into public.edit_jobs (script_id, client_id, editor_id, due_date, client_label, style_notes, house_kit)
  values (
    s.id, s.client_id, p_editor_id, p_due_date,
    (select coalesce(nullif(c.business, ''), c.name) from public.clients c where c.id = s.client_id),
    coalesce((select i.style_notes from public.script_internal i where i.script_id = s.id), ''),
    coalesce(private.edit_kit_text(s.client_id), '')
  )
  returning id into v_job;

  update public.scripts set stage = 'in_edit' where id = s.id;
  return v_job;
end
$$;

revoke all on function private.edit_kit_text(uuid) from anon, public, authenticated;
grant execute on function private.edit_kit_text(uuid) to service_role;
