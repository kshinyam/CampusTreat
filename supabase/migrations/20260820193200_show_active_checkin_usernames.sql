-- Campus TREAT
-- Show authenticated users which public usernames are actively checked in
-- at each campus building.
--
-- This intentionally exposes only:
--   location_id
--   user_id
--   public username
--
-- It does not expose GPS coordinates, email addresses, or check-in timestamps.
-- Only active, non-ended check-ins are returned.

create or replace function public.get_campus_checkin_people()
returns table (
  location_id text,
  user_id text,
  username text
)
language sql
stable
security definer
set search_path = public
as $$
  with latest_active_checkin as (
    select distinct on (c.user_id)
      c.location_id,
      c.user_id,
      c.started_at
    from public.campus_checkins c
    where c.ended_at is null
      and c.expires_at > now()
    order by
      c.user_id,
      c.started_at desc
  )
  select
    checkin.location_id::text,
    checkin.user_id::text,
    coalesce(profile.username, 'Patriot')::text
  from latest_active_checkin checkin
  left join public.public_profiles profile
    on profile.user_id = checkin.user_id
  order by
    profile.username nulls last,
    checkin.user_id;
$$;

revoke all
on function public.get_campus_checkin_people()
from public;

revoke all
on function public.get_campus_checkin_people()
from anon;

grant execute
on function public.get_campus_checkin_people()
to authenticated;